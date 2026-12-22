/**
 * Pruebas de integración del módulo Catálogo.
 * Usan una base SQLite temporal (nunca tocan data/sushi_pos.db).
 * Ejecutar con:  npm test
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

// DB temporal: debe definirse ANTES de cargar la app (dotenv no pisa variables ya definidas)
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sushi-pos-test-'));
process.env.DB_PATH = path.join(tmpDir, 'test.db');

const app = require('../src/app');
const { initDatabase, closeDatabase } = require('../src/config/database');
const { seedDatabase } = require('../src/config/seed');

let server;
let base;
const tokens = {};

async function api(method, url, { token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${base}${url}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch (_e) {
    json = null;
  }
  return { status: res.status, body: json };
}

async function login(username, password) {
  const res = await api('POST', '/auth/login', { body: { username, password } });
  assert.equal(res.status, 200, `login ${username}`);
  return res.body.data.token;
}

before(async () => {
  initDatabase();
  await seedDatabase();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
  tokens.admin = await login('admin', 'admin123');
  tokens.cajero = await login('cajero', 'cajero123');
  tokens.cocina = await login('cocina', 'cocina123');
});

after(() => {
  server.close();
  closeDatabase();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('login con usuario inexistente -> 401 genérico', async () => {
  const res = await api('POST', '/auth/login', { body: { username: 'fantasma', password: 'xxxxxx' } });
  assert.equal(res.status, 401);
  assert.equal(res.body.code, 'INVALID_CREDENTIALS');
});

test('sin token -> 401 en todo el catálogo', async () => {
  assert.equal((await api('GET', '/catalogo/categorias')).status, 401);
  assert.equal((await api('GET', '/catalogo/productos')).status, 401);
});

test('lectura permitida para admin, cajero y cocina', async () => {
  for (const rol of ['admin', 'cajero', 'cocina']) {
    const cats = await api('GET', '/catalogo/categorias', { token: tokens[rol] });
    assert.equal(cats.status, 200, `categorias ${rol}`);
    assert.equal(cats.body.data.categorias.length, 2);
    const prods = await api('GET', '/catalogo/productos', { token: tokens[rol] });
    assert.equal(prods.status, 200, `productos ${rol}`);
    assert.equal(prods.body.data.productos.length, 6);
    assert.equal(typeof prods.body.data.productos[0].disponible, 'boolean');
  }
});

test('escritura prohibida (403) para cajero y cocina en TODAS las rutas de escritura', async () => {
  const writes = [
    ['POST', '/catalogo/categorias', { nombre: 'Intruso' }],
    ['PUT', '/catalogo/categorias/1', { nombre: 'Intruso' }],
    ['PATCH', '/catalogo/categorias/1/estado', { activa: false }],
    ['POST', '/catalogo/productos', { categoria_id: 1, nombre: 'Intruso', precio: 1000 }],
    ['PUT', '/catalogo/productos/1', { categoria_id: 1, nombre: 'Intruso', precio: 1000 }],
    ['PATCH', '/catalogo/productos/1/disponibilidad', { disponible: false }],
  ];
  for (const rol of ['cajero', 'cocina']) {
    for (const [method, url, body] of writes) {
      const res = await api(method, url, { token: tokens[rol], body });
      assert.equal(res.status, 403, `${rol} ${method} ${url}`);
      assert.equal(res.body.code, 'FORBIDDEN_ROLE');
    }
  }
  // Nada cambió
  const prod = await api('GET', '/catalogo/productos/1', { token: tokens.admin });
  assert.equal(prod.body.data.producto.disponible, true);
  assert.notEqual(prod.body.data.producto.nombre, 'Intruso');
});

test('categorías: crear, duplicado, validaciones, editar y activar/desactivar', async () => {
  const t = tokens.admin;

  const created = await api('POST', '/catalogo/categorias', { token: t, body: { nombre: '  Bebidas  ' } });
  assert.equal(created.status, 201);
  const cat = created.body.data.categoria;
  assert.equal(cat.nombre, 'Bebidas');
  assert.equal(cat.orden, 3); // max(orden)=2 -> 3
  assert.equal(cat.activa, true);

  const dup = await api('POST', '/catalogo/categorias', { token: t, body: { nombre: 'bebidas' } });
  assert.equal(dup.status, 409);

  assert.equal((await api('POST', '/catalogo/categorias', { token: t, body: { nombre: 'x' } })).status, 400);
  assert.equal((await api('POST', '/catalogo/categorias', { token: t, body: { nombre: 'Ok', orden: -1 } })).status, 400);
  assert.equal((await api('POST', '/catalogo/categorias', { token: t, body: { nombre: 'Ok', orden: 1.5 } })).status, 400);
  assert.equal((await api('POST', '/catalogo/categorias', { token: t, body: {} })).status, 400);

  const edited = await api('PUT', `/catalogo/categorias/${cat.id}`, { token: t, body: { nombre: 'Bebidas y Jugos', orden: 9 } });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.data.categoria.nombre, 'Bebidas y Jugos');
  assert.equal(edited.body.data.categoria.orden, 9);

  // Renombrar a un nombre de otra categoría -> 409
  const clash = await api('PUT', `/catalogo/categorias/${cat.id}`, { token: t, body: { nombre: 'Rolls Especiales' } });
  assert.equal(clash.status, 409);
  // Guardar con su mismo nombre es válido
  const same = await api('PUT', `/catalogo/categorias/${cat.id}`, { token: t, body: { nombre: 'Bebidas y Jugos' } });
  assert.equal(same.status, 200);
  assert.equal(same.body.data.categoria.orden, 9); // orden se conserva si no se envía

  assert.equal((await api('PUT', '/catalogo/categorias/9999', { token: t, body: { nombre: 'Nada' } })).status, 404);
  assert.equal((await api('PUT', '/catalogo/categorias/abc', { token: t, body: { nombre: 'Nada' } })).status, 400);

  const off = await api('PATCH', `/catalogo/categorias/${cat.id}/estado`, { token: t, body: { activa: false } });
  assert.equal(off.status, 200);
  assert.equal(off.body.data.categoria.activa, false);
  const on = await api('PATCH', `/catalogo/categorias/${cat.id}/estado`, { token: t, body: { activa: true } });
  assert.equal(on.body.data.categoria.activa, true);

  assert.equal((await api('PATCH', `/catalogo/categorias/${cat.id}/estado`, { token: t, body: { activa: 'no' } })).status, 400);
  assert.equal((await api('PATCH', `/catalogo/categorias/${cat.id}/estado`, { token: t, body: {} })).status, 400);
  assert.equal((await api('PATCH', '/catalogo/categorias/9999/estado', { token: t, body: { activa: true } })).status, 404);
});

test('productos: crear, validar precio entero >= 0 y categoría existente', async () => {
  const t = tokens.admin;
  const ok = { categoria_id: 1, nombre: 'Roll de prueba', descripcion: 'desc', precio: 7990 };

  const created = await api('POST', '/catalogo/productos', { token: t, body: ok });
  assert.equal(created.status, 201);
  const prod = created.body.data.producto;
  assert.equal(prod.precio, 7990);
  assert.equal(prod.disponible, true);
  assert.equal(prod.categoria_nombre, 'Rolls Especiales');

  // Precio 0 es válido
  assert.equal((await api('POST', '/catalogo/productos', { token: t, body: { ...ok, nombre: 'Gratis', precio: 0 } })).status, 201);

  // Precios inválidos
  for (const precio of [-1, 10.5, '1000', 'abc', true, 99999999999]) {
    const res = await api('POST', '/catalogo/productos', { token: t, body: { ...ok, precio } });
    assert.equal(res.status, 400, `precio ${JSON.stringify(precio)}`);
    assert.equal(res.body.code, 'INVALID_PRICE');
  }
  assert.equal((await api('POST', '/catalogo/productos', { token: t, body: { ...ok, precio: null } })).status, 400);

  // Categoría inexistente / inválida
  assert.equal((await api('POST', '/catalogo/productos', { token: t, body: { ...ok, categoria_id: 9999 } })).status, 404);
  assert.equal((await api('POST', '/catalogo/productos', { token: t, body: { ...ok, categoria_id: 'x' } })).status, 400);
  // Nombre inválido
  assert.equal((await api('POST', '/catalogo/productos', { token: t, body: { ...ok, nombre: ' ' } })).status, 400);

  // Editar
  const edited = await api('PUT', `/catalogo/productos/${prod.id}`, {
    token: t,
    body: { categoria_id: 2, nombre: 'Roll editado', descripcion: '', precio: 8490 },
  });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.data.producto.categoria_id, 2);
  assert.equal(edited.body.data.producto.categoria_nombre, 'Handrolls & Calientes');
  assert.equal(edited.body.data.producto.precio, 8490);

  // Editar con categoría inexistente / precio inválido / producto inexistente
  assert.equal((await api('PUT', `/catalogo/productos/${prod.id}`, { token: t, body: { ...ok, categoria_id: 9999 } })).status, 404);
  assert.equal((await api('PUT', `/catalogo/productos/${prod.id}`, { token: t, body: { ...ok, precio: -5 } })).status, 400);
  assert.equal((await api('PUT', '/catalogo/productos/9999', { token: t, body: ok })).status, 404);

  // El producto no cambió tras los intentos fallidos
  const check = await api('GET', `/catalogo/productos/${prod.id}`, { token: t });
  assert.equal(check.body.data.producto.precio, 8490);
});

test('PATCH disponibilidad: alterna disponible/agotado y valida entrada', async () => {
  const t = tokens.admin;
  const off = await api('PATCH', '/catalogo/productos/1/disponibilidad', { token: t, body: { disponible: false } });
  assert.equal(off.status, 200);
  assert.equal(off.body.data.producto.disponible, false);
  assert.match(off.body.message, /agotado/);

  const on = await api('PATCH', '/catalogo/productos/1/disponibilidad', { token: t, body: { disponible: true } });
  assert.equal(on.body.data.producto.disponible, true);

  assert.equal((await api('PATCH', '/catalogo/productos/1/disponibilidad', { token: t, body: { disponible: 'si' } })).status, 400);
  assert.equal((await api('PATCH', '/catalogo/productos/1/disponibilidad', { token: t, body: {} })).status, 400);
  assert.equal((await api('PATCH', '/catalogo/productos/9999/disponibilidad', { token: t, body: { disponible: true } })).status, 404);
});

test('filtros de productos por categoría y disponibilidad', async () => {
  const t = tokens.cajero; // lectura permitida
  await api('PATCH', '/catalogo/productos/2/disponibilidad', { token: tokens.admin, body: { disponible: false } });

  const agotados = await api('GET', '/catalogo/productos?disponible=false', { token: t });
  assert.equal(agotados.status, 200);
  assert.ok(agotados.body.data.productos.length >= 1);
  assert.ok(agotados.body.data.productos.every((p) => p.disponible === false));

  const disponibles = await api('GET', '/catalogo/productos?disponible=true', { token: t });
  assert.ok(disponibles.body.data.productos.every((p) => p.disponible === true));

  const porCat = await api('GET', '/catalogo/productos?categoria_id=1', { token: t });
  assert.ok(porCat.body.data.productos.length >= 1);
  assert.ok(porCat.body.data.productos.every((p) => p.categoria_id === 1));

  const combinado = await api('GET', '/catalogo/productos?categoria_id=1&disponible=false', { token: t });
  assert.ok(combinado.body.data.productos.every((p) => p.categoria_id === 1 && p.disponible === false));

  // Entradas maliciosas o inválidas en filtros -> 400 (nunca llegan al SQL)
  assert.equal((await api('GET', '/catalogo/productos?categoria_id=1%20OR%201=1', { token: t })).status, 400);
  assert.equal((await api('GET', "/catalogo/productos?disponible=1;DROP%20TABLE%20productos", { token: t })).status, 400);

  // La tabla sigue intacta
  const all = await api('GET', '/catalogo/productos', { token: t });
  assert.ok(all.body.data.productos.length >= 6);
});

test('no existe borrado físico (DELETE no está disponible)', async () => {
  const t = tokens.admin;
  assert.equal((await api('DELETE', '/catalogo/productos/1', { token: t })).status, 404);
  assert.equal((await api('DELETE', '/catalogo/categorias/1', { token: t })).status, 404);
  assert.equal((await api('GET', '/catalogo/productos/1', { token: t })).status, 200);
});

test('categorías y extras: unicidad sin distinguir mayúsculas ni normalización Unicode', async () => {
  const t = tokens.admin;

  const cat = await api('POST', '/catalogo/categorias', { token: t, body: { nombre: 'Salmón' } });
  assert.equal(cat.status, 201);
  const catId = cat.body.data.categoria.id;

  const dupCat = await api('POST', '/catalogo/categorias', { token: t, body: { nombre: 'SALMÓN' } });
  assert.equal(dupCat.status, 409);
  assert.equal(dupCat.body.code, 'CATEGORY_NAME_TAKEN');

  // Forma descompuesta (NFD) de "Salmón" debe colisionar con la forma compuesta (NFC)
  const dupCatNfd = await api('POST', '/catalogo/categorias', {
    token: t,
    body: { nombre: 'Salmo\u0301n' },
  });
  assert.equal(dupCatNfd.status, 409);

  const cat2 = await api('POST', '/catalogo/categorias', { token: t, body: { nombre: 'Postres' } });
  assert.equal(cat2.status, 201);
  const clash = await api('PUT', `/catalogo/categorias/${cat2.body.data.categoria.id}`, {
    token: t,
    body: { nombre: 'SALMÓN' },
  });
  assert.equal(clash.status, 409);
  // Guardar su propio nombre sí se permite
  const same = await api('PUT', `/catalogo/categorias/${catId}`, { token: t, body: { nombre: 'Salmón' } });
  assert.equal(same.status, 200);

  const extra = await api('POST', '/catalogo/extras', {
    token: t,
    body: { nombre: 'Salmón', precio: 500 },
  });
  assert.equal(extra.status, 201);
  const extraId = extra.body.data.extra.id;

  const dupExtra = await api('POST', '/catalogo/extras', {
    token: t,
    body: { nombre: 'SALMÓN', precio: 700 },
  });
  assert.equal(dupExtra.status, 409);
  assert.equal(dupExtra.body.code, 'EXTRA_NAME_TAKEN');

  const dupExtraNfd = await api('POST', '/catalogo/extras', {
    token: t,
    body: { nombre: 'Salmo\u0301n', precio: 700 },
  });
  assert.equal(dupExtraNfd.status, 409);

  const extra2 = await api('POST', '/catalogo/extras', {
    token: t,
    body: { nombre: 'Palta', precio: 300 },
  });
  assert.equal(extra2.status, 201);
  const clashExtra = await api('PUT', `/catalogo/extras/${extra2.body.data.extra.id}`, {
    token: t,
    body: { nombre: 'SALMÓN', precio: 300 },
  });
  assert.equal(clashExtra.status, 409);
  const sameExtra = await api('PUT', `/catalogo/extras/${extraId}`, {
    token: t,
    body: { nombre: 'Salmón', precio: 550 },
  });
  assert.equal(sameExtra.status, 200);
  assert.equal(sameExtra.body.data.extra.precio, 550);
});
