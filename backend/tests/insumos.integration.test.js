/**
 * Pruebas de integración del módulo Insumos: permisos exclusivos admin,
 * CRUD, alertas de stock y movimientos transaccionales (entrada/salida/ajuste).
 * Usan una base SQLite temporal (nunca tocan data/sushi_pos.db).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sushi-pos-test-'));
process.env.DB_PATH = path.join(tmpDir, 'test.db');

const app = require('../src/app');
const { db, initDatabase, closeDatabase } = require('../src/config/database');
const { seedDatabase } = require('../src/config/seed');

let server;
let base;
const tokens = {};
const insumos = {};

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

test('insumos es exclusivo de admin: sin token 401; cajero y cocina 403 en todas las rutas', async () => {
  const rutas = [
    ['GET', '/insumos'],
    ['GET', '/insumos/alertas'],
    ['POST', '/insumos', { nombre: 'Intruso', unidad: 'kg' }],
    ['PUT', '/insumos/1', { nombre: 'Intruso' }],
    ['POST', '/insumos/1/movimientos', { tipo: 'entrada', cantidad: 1 }],
    ['GET', '/insumos/1/movimientos'],
  ];

  for (const [method, url, body] of rutas) {
    assert.equal((await api(method, url, { body })).status, 401, `sin token ${method} ${url}`);
    for (const rol of ['cajero', 'cocina']) {
      const res = await api(method, url, { token: tokens[rol], body });
      assert.equal(res.status, 403, `${rol} ${method} ${url}`);
      assert.equal(res.body.code, 'FORBIDDEN_ROLE', `${rol} ${method} ${url}`);
    }
  }

  const list = await api('GET', '/insumos', { token: tokens.admin });
  assert.equal(list.status, 200);
  assert.equal(list.body.data.insumos.length, 0, 'los intentos prohibidos no crearon insumos');
});

test('crear insumo: normaliza, valida unidad/stocks y rechaza duplicados sin distinguir mayúsculas', async () => {
  const t = tokens.admin;
  assert.equal((await api('POST', '/insumos', { token: t, body: {} })).status, 400);
  assert.equal((await api('POST', '/insumos', { token: t, body: { nombre: 'Arroz' } })).status, 400);

  const malos = [
    [{ nombre: 'A', unidad: 'kg' }, 'INVALID_NAME'],
    [{ nombre: 'x'.repeat(81), unidad: 'kg' }, 'INVALID_NAME'],
    [{ nombre: 'Arroz', unidad: 'lb' }, 'INVALID_UNIT'],
    [{ nombre: 'Arroz', unidad: ' KG ' }, 'INVALID_UNIT'],
    [{ nombre: 'Arroz', unidad: 'kg', stock_actual: -1 }, 'INVALID_STOCK'],
    [{ nombre: 'Arroz', unidad: 'kg', stock_actual: '5' }, 'INVALID_STOCK'],
    [{ nombre: 'Arroz', unidad: 'kg', stock_minimo: -0.5 }, 'INVALID_STOCK'],
    [{ nombre: 'Arroz', unidad: 'kg', stock_minimo: '2' }, 'INVALID_STOCK'],
  ];
  for (const [body, code] of malos) {
    const res = await api('POST', '/insumos', { token: t, body });
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.code, code, JSON.stringify(body));
  }

  const creado = await api('POST', '/insumos', {
    token: t,
    body: { nombre: '  Arroz  ', unidad: 'kg', stock_actual: 5, stock_minimo: 5 },
  });
  assert.equal(creado.status, 201);
  const arroz = creado.body.data.insumo;
  insumos.arroz = arroz;
  assert.equal(arroz.nombre, 'Arroz');
  assert.equal(arroz.stock_actual, 5);
  assert.equal(arroz.stock_minimo, 5);
  assert.equal(arroz.activo, true);
  assert.equal(arroz.stock_bajo, true, 'stock igual al mínimo ya es stock bajo');

  const dup = await api('POST', '/insumos', {
    token: t,
    body: { nombre: 'arroz', unidad: 'g' },
  });
  assert.equal(dup.status, 409);
  assert.equal(dup.body.code, 'INSUMO_NAME_TAKEN');

  const salmon = await api('POST', '/insumos', {
    token: t,
    body: { nombre: 'Salmón', unidad: 'g' },
  });
  assert.equal(salmon.status, 201);
  insumos.salmon = salmon.body.data.insumo;
  assert.equal(insumos.salmon.stock_actual, 0);
  assert.equal(insumos.salmon.stock_minimo, 0);
  assert.equal(insumos.salmon.stock_bajo, true);
});

test('editar insumo: valida booleanos estrictos, duplicados y existencia', async () => {
  const t = tokens.admin;
  const id = insumos.arroz.id;

  const upd = await api('PUT', `/insumos/${id}`, {
    token: t,
    body: { stock_minimo: 10, activo: false },
  });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.data.insumo.stock_minimo, 10);
  assert.equal(upd.body.data.insumo.activo, false);
  assert.equal(upd.body.data.insumo.stock_actual, 5, 'editar nunca cambia el stock actual');

  assert.equal((await api('PUT', `/insumos/${id}`, { token: t, body: { activo: 'false' } })).status, 400);
  assert.equal((await api('PUT', `/insumos/${id}`, { token: t, body: { activo: 0 } })).body.code, 'INVALID_BOOLEAN');

  const dup = await api('PUT', `/insumos/${id}`, { token: t, body: { nombre: 'SALMÓN' } });
  assert.equal(dup.status, 409);
  assert.equal(dup.body.code, 'INSUMO_NAME_TAKEN');

  // Guardar su propio nombre es válido
  assert.equal((await api('PUT', `/insumos/${id}`, { token: t, body: { nombre: 'Arroz' } })).status, 200);
  assert.equal((await api('PUT', '/insumos/9999', { token: t, body: { nombre: 'Nada' } })).status, 404);
  assert.equal((await api('PUT', '/insumos/abc', { token: t, body: { nombre: 'Nada' } })).status, 400);
  assert.equal((await api('PUT', `/insumos/${id}`, { token: t, body: { unidad: 'ton' } })).status, 400);
});

test('listado, filtro solo_bajo y alertas excluyen insumos inactivos', async () => {
  const t = tokens.admin;

  const todos = await api('GET', '/insumos', { token: t });
  assert.equal(todos.status, 200);
  assert.equal(todos.body.data.insumos.length, 2);

  const bajos = await api('GET', '/insumos?solo_bajo=true', { token: t });
  assert.equal(bajos.body.data.insumos.length, 2);
  assert.ok(bajos.body.data.insumos.every((i) => i.stock_bajo === true));

  for (const valor of ['quizas', 'TRUE', '2']) {
    const res = await api('GET', `/insumos?solo_bajo=${valor}`, { token: t });
    assert.equal(res.status, 400, valor);
    assert.equal(res.body.code, 'INVALID_FILTER');
  }

  // Arroz está inactivo: no debe aparecer en alertas
  let alertas = await api('GET', '/insumos/alertas', { token: t });
  assert.equal(alertas.body.data.total, 1);
  assert.deepEqual(alertas.body.data.insumos.map((i) => i.nombre), ['Salmón']);
  assert.equal(alertas.body.data.alertas.length, 1);

  // Al reactivarlo vuelve a alertar (5 <= 10)
  assert.equal((await api('PUT', `/insumos/${insumos.arroz.id}`, { token: t, body: { activo: true } })).status, 200);
  alertas = await api('GET', '/insumos/alertas', { token: t });
  assert.equal(alertas.body.data.total, 2);
  assert.ok(alertas.body.data.insumos.every((i) => i.activo && i.stock_bajo));

  // Salmón deja de estar bajo al tener stock > mínimo (0)
  await api('POST', `/insumos/${insumos.salmon.id}/movimientos`, {
    token: t,
    body: { tipo: 'entrada', cantidad: 100, motivo: 'Compra inicial' },
  });
  alertas = await api('GET', '/insumos/alertas', { token: t });
  assert.equal(alertas.body.data.total, 1);
  assert.equal(alertas.body.data.insumos[0].nombre, 'Arroz');

  // Filtro solo_bajo refleja el cambio
  const bajosAhora = await api('GET', '/insumos?solo_bajo=1', { token: t });
  assert.deepEqual(bajosAhora.body.data.insumos.map((i) => i.nombre), ['Arroz']);
});

test('movimientos: entrada, salida, ajuste e historial con usuario y motivo', async () => {
  const t = tokens.admin;
  const id = insumos.salmon.id; // stock actual: 100

  const entrada = await api('POST', `/insumos/${id}/movimientos`, {
    token: t,
    body: { tipo: 'entrada', cantidad: 10.5, motivo: '  Reposición proveedor  ' },
  });
  assert.equal(entrada.status, 201);
  assert.equal(entrada.body.data.insumo.stock_actual, 110.5);
  assert.equal(entrada.body.data.movimiento.tipo, 'entrada');
  assert.equal(entrada.body.data.movimiento.cantidad, 10.5);
  assert.equal(entrada.body.data.movimiento.motivo, 'Reposición proveedor');
  assert.equal(entrada.body.data.movimiento.usuario_id, 1);
  assert.equal(entrada.body.data.movimiento.usuario_nombre, 'Administrador General');
  assert.ok(entrada.body.data.movimiento.creado_en);

  const salida = await api('POST', `/insumos/${id}/movimientos`, {
    token: t,
    body: { tipo: 'salida', cantidad: 3.5, motivo: 'Merma' },
  });
  assert.equal(salida.status, 201);
  assert.equal(salida.body.data.insumo.stock_actual, 107);

  const ajuste = await api('POST', `/insumos/${id}/movimientos`, {
    token: t,
    body: { tipo: 'ajuste', cantidad: 2.25, motivo: 'Conteo físico' },
  });
  assert.equal(ajuste.status, 201);
  assert.equal(ajuste.body.data.insumo.stock_actual, 2.25);

  // Historial: más reciente primero
  const hist = await api('GET', `/insumos/${id}/movimientos`, { token: t });
  assert.equal(hist.status, 200);
  const movs = hist.body.data.movimientos;
  assert.equal(movs.length, 4); // incluye la entrada inicial del test anterior
  assert.deepEqual(movs.map((m) => m.tipo), ['ajuste', 'salida', 'entrada', 'entrada']);
  assert.equal(movs[0].cantidad, 2.25);

  const limitado = await api('GET', `/insumos/${id}/movimientos?limit=2`, { token: t });
  assert.equal(limitado.body.data.movimientos.length, 2);
  for (const limit of ['0', '501', 'abc', '1.5', '-1']) {
    const res = await api('GET', `/insumos/${id}/movimientos?limit=${limit}`, { token: t });
    assert.equal(res.status, 400, limit);
    assert.equal(res.body.code, 'INVALID_FILTER');
  }
});

test('salida sin stock suficiente -> 409 y rollback total (stock e historial intactos)', async () => {
  const t = tokens.admin;
  const id = insumos.salmon.id; // stock actual: 2.25
  const antes = await api('GET', `/insumos/${id}/movimientos`, { token: t });
  const totalAntes = antes.body.data.movimientos.length;

  const res = await api('POST', `/insumos/${id}/movimientos`, {
    token: t,
    body: { tipo: 'salida', cantidad: 10, motivo: 'Merma excesiva' },
  });
  assert.equal(res.status, 409);
  assert.equal(res.body.code, 'STOCK_INSUFICIENTE');
  assert.match(res.body.message, /Stock insuficiente/);

  const lista = await api('GET', '/insumos', { token: t });
  assert.equal(lista.body.data.insumos.find((i) => i.id === id).stock_actual, 2.25);
  const despues = await api('GET', `/insumos/${id}/movimientos`, { token: t });
  assert.equal(despues.body.data.movimientos.length, totalAntes, 'no debe registrar movimiento fallido');

  // Salida exacta al stock disponible sí se permite y deja en 0
  const exacta = await api('POST', `/insumos/${id}/movimientos`, {
    token: t,
    body: { tipo: 'salida', cantidad: 2.25 },
  });
  assert.equal(exacta.status, 201);
  assert.equal(exacta.body.data.insumo.stock_actual, 0);
  assert.equal(exacta.body.data.movimiento.motivo, '');
});

test('validaciones de movimientos, insumo inactivo e inexistente', async () => {
  const t = tokens.admin;
  const id = insumos.salmon.id;

  const casos = [
    [{ tipo: 'robo', cantidad: 1 }, 400, 'INVALID_MOVEMENT_TYPE'],
    [{ tipo: 'entrada', cantidad: 0 }, 400, 'INVALID_QUANTITY'],
    [{ tipo: 'entrada', cantidad: -2 }, 400, 'INVALID_QUANTITY'],
    [{ tipo: 'salida', cantidad: 0 }, 400, 'INVALID_QUANTITY'],
    [{ tipo: 'ajuste', cantidad: -1 }, 400, 'INVALID_QUANTITY'],
    [{ tipo: 'entrada', cantidad: '2' }, 400, 'INVALID_QUANTITY'],
    [{ tipo: 'entrada', cantidad: null }, 400, 'MISSING_REQUIRED_FIELDS'],
    [{ tipo: 'entrada', cantidad: 1, motivo: 123 }, 400, 'INVALID_REASON'],
    [{ tipo: 'entrada', cantidad: 1, motivo: 'x'.repeat(301) }, 400, 'INVALID_REASON'],
  ];
  for (const [body, status, code] of casos) {
    const res = await api('POST', `/insumos/${id}/movimientos`, { token: t, body });
    assert.equal(res.status, status, JSON.stringify(body));
    assert.equal(res.body.code, code, JSON.stringify(body));
  }
  assert.equal((await api('POST', `/insumos/${id}/movimientos`, { token: t, body: {} })).status, 400);
  assert.equal(
    (await api('POST', '/insumos/9999/movimientos', { token: t, body: { tipo: 'entrada', cantidad: 1 } })).status,
    404
  );
  assert.equal(
    (await api('POST', '/insumos/abc/movimientos', { token: t, body: { tipo: 'entrada', cantidad: 1 } })).status,
    400
  );
  assert.equal((await api('GET', '/insumos/9999/movimientos', { token: t })).status, 404);
  assert.equal((await api('GET', '/insumos/abc/movimientos', { token: t })).status, 400);

  // Ajuste a 0 es válido
  const cero = await api('POST', `/insumos/${id}/movimientos`, {
    token: t,
    body: { tipo: 'ajuste', cantidad: 0 },
  });
  assert.equal(cero.status, 201);
  assert.equal(cero.body.data.insumo.stock_actual, 0);

  // Insumo inactivo: rechaza movimientos sin alterar stock ni historial
  await api('PUT', `/insumos/${id}`, { token: t, body: { activo: false } });
  const antes = db.prepare('SELECT stock_actual FROM insumos WHERE id = ?').get(id).stock_actual;
  const movAntes = db.prepare('SELECT COUNT(*) AS c FROM movimientos_insumo WHERE insumo_id = ?').get(id).c;
  const inactivo = await api('POST', `/insumos/${id}/movimientos`, {
    token: t,
    body: { tipo: 'entrada', cantidad: 5 },
  });
  assert.equal(inactivo.status, 409);
  assert.equal(inactivo.body.code, 'INSUMO_INACTIVO');
  assert.equal(db.prepare('SELECT stock_actual FROM insumos WHERE id = ?').get(id).stock_actual, antes);
  assert.equal(db.prepare('SELECT COUNT(*) AS c FROM movimientos_insumo WHERE insumo_id = ?').get(id).c, movAntes);
});
