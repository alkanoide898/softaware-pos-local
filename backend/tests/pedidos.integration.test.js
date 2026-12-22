/**
 * Pruebas de integración del módulo Pedidos.
 * Usan una base SQLite temporal (nunca tocan data/sushi_pos.db).
 * Ejecutar con:  npm test
 *
 * Productos del seed: 1=$6.990, 2=$6.490, 3=$5.990 (cat. 1) · 4=$4.290, 5=$3.990, 6=$4.490 (cat. 2)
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

const countPedidos = () => db.prepare('SELECT COUNT(*) AS c FROM pedidos').get().c;
const countDetalles = () => db.prepare('SELECT COUNT(*) AS c FROM detalle_pedidos').get().c;

/** Crea un pedido válido (retiro) como cajero; permite sobreescribir campos. */
async function crearPedido(overrides = {}, token = tokens.cajero) {
  return api('POST', '/pedidos', {
    token,
    body: { tipo_entrega: 'retiro', items: [{ producto_id: 1, cantidad: 1 }], ...overrides },
  });
}

async function setDisponible(id, disponible) {
  const res = await api('PATCH', `/catalogo/productos/${id}/disponibilidad`, {
    token: tokens.admin,
    body: { disponible },
  });
  assert.equal(res.status, 200);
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

// ---------- Permisos ----------

test('sin token -> 401 en todas las rutas de pedidos', async () => {
  assert.equal((await api('GET', '/pedidos')).status, 401);
  assert.equal((await api('GET', '/pedidos/cocina')).status, 401);
  assert.equal((await api('POST', '/pedidos', { body: {} })).status, 401);
  assert.equal((await api('PATCH', '/pedidos/1/estado', { body: { estado: 'listo' } })).status, 401);
});

test('crear pedido: cocina recibe 403; cajero y admin pueden', async () => {
  const before = countPedidos();
  const cocina = await crearPedido({}, tokens.cocina);
  assert.equal(cocina.status, 403);
  assert.equal(cocina.body.code, 'FORBIDDEN_ROLE');
  assert.equal(countPedidos(), before, 'cocina no debe crear nada');

  assert.equal((await crearPedido({}, tokens.cajero)).status, 201);
  assert.equal((await crearPedido({}, tokens.admin)).status, 201);
});

// ---------- Seguridad de precios ----------

test('el servidor ignora precios, subtotales y totales enviados por el cliente', async () => {
  const res = await api('POST', '/pedidos', {
    token: tokens.cajero,
    body: {
      tipo_entrega: 'retiro',
      total: 1,
      subtotal: 1,
      items: [
        { producto_id: 1, cantidad: 2, precio_unitario: 1, subtotal: 2, precio: 1 }, // 2 x 6.990
        { producto_id: 4, cantidad: 1, precio_unitario: 1 }, // 1 x 4.290
      ],
    },
  });
  assert.equal(res.status, 201);
  const pedido = res.body.data.pedido;
  assert.equal(pedido.total, 2 * 6990 + 4290);
  const item1 = pedido.items.find((i) => i.producto_id === 1);
  assert.equal(item1.precio_unitario, 6990);
  assert.equal(item1.subtotal, 13980);
  assert.equal(item1.producto_nombre, 'Acevichado Roll (10 cortes)');
  assert.equal(pedido.items.find((i) => i.producto_id === 4).precio_unitario, 4290);
  assert.equal(pedido.estado, 'pendiente');
  assert.equal(pedido.pagado, false);
});

test('el precio_unitario guardado es histórico: cambiar el precio no altera pedidos anteriores', async () => {
  const creado = await crearPedido({ items: [{ producto_id: 2, cantidad: 3 }] });
  assert.equal(creado.body.data.pedido.total, 3 * 6490);
  const id = creado.body.data.pedido.id;

  const edit = await api('PUT', '/catalogo/productos/2', {
    token: tokens.admin,
    body: { categoria_id: 1, nombre: 'Sake Avocado Roll (10 cortes)', descripcion: '', precio: 9990 },
  });
  assert.equal(edit.status, 200);

  const viejo = await api('GET', `/pedidos/${id}`, { token: tokens.cajero });
  assert.equal(viejo.body.data.pedido.items[0].precio_unitario, 6490);
  assert.equal(viejo.body.data.pedido.total, 3 * 6490);

  const nuevo = await crearPedido({ items: [{ producto_id: 2, cantidad: 1 }] });
  assert.equal(nuevo.body.data.pedido.total, 9990);
});

// ---------- Disponibilidad y rollback ----------

test('producto agotado, categoría inactiva o inexistente se rechazan sin guardar nada', async () => {
  const p0 = countPedidos();
  const d0 = countDetalles();

  await setDisponible(5, false);
  const agotado = await crearPedido({ items: [{ producto_id: 5, cantidad: 1 }] });
  assert.equal(agotado.status, 409);
  assert.equal(agotado.body.code, 'PRODUCT_UNAVAILABLE');
  assert.match(agotado.body.message, /agotado/);
  await setDisponible(5, true);

  const inexistente = await crearPedido({ items: [{ producto_id: 9999, cantidad: 1 }] });
  assert.equal(inexistente.status, 404);
  assert.equal(inexistente.body.code, 'PRODUCT_NOT_FOUND');

  // Categoría 2 desactivada -> sus productos no se pueden vender
  const off = await api('PATCH', '/catalogo/categorias/2/estado', { token: tokens.admin, body: { activa: false } });
  assert.equal(off.status, 200);
  const inactiva = await crearPedido({ items: [{ producto_id: 6, cantidad: 1 }] });
  assert.equal(inactiva.status, 409);
  assert.equal(inactiva.body.code, 'CATEGORY_INACTIVE');
  await api('PATCH', '/catalogo/categorias/2/estado', { token: tokens.admin, body: { activa: true } });

  assert.equal(countPedidos(), p0);
  assert.equal(countDetalles(), d0);

  // Con todo restablecido, el mismo producto sí se vende
  assert.equal((await crearPedido({ items: [{ producto_id: 5, cantidad: 1 }] })).status, 201);
});

test('ROLLBACK: si un ítem es inválido no se guarda nada (ni cabecera, ni detalle, ni número de orden)', async () => {
  // Pedido válido previo para conocer el correlativo actual
  const previo = await crearPedido();
  const ultimoNumero = previo.body.data.pedido.numero_orden;
  const p0 = countPedidos();
  const d0 = countDetalles();

  await setDisponible(3, false);
  // Ítems 1 y 2 válidos, el 3 agotado: la cabecera y 2 detalles ya se insertaron cuando falla
  const res = await crearPedido({
    items: [
      { producto_id: 1, cantidad: 1 },
      { producto_id: 4, cantidad: 2 },
      { producto_id: 3, cantidad: 1 },
    ],
  });
  assert.equal(res.status, 409);
  await setDisponible(3, true);

  assert.equal(countPedidos(), p0, 'no debe quedar cabecera huérfana');
  assert.equal(countDetalles(), d0, 'no deben quedar detalles huérfanos');
  assert.equal(
    db.prepare('SELECT COUNT(*) AS c FROM pedidos WHERE total = 0').get().c,
    0,
    'no debe quedar ningún pedido con total 0'
  );

  // El número de orden fallido no se consume: el siguiente es correlativo sin saltos
  const siguiente = await crearPedido();
  assert.equal(siguiente.body.data.pedido.numero_orden, ultimoNumero + 1);
});

// ---------- Validaciones ----------

test('validaciones de ítems y cantidades', async () => {
  const p0 = countPedidos();
  const casos = [
    [{ items: [] }, 'EMPTY_ITEMS'],
    [{ items: undefined }, 'EMPTY_ITEMS'],
    [{ items: 'no-es-lista' }, 'EMPTY_ITEMS'],
    [{ items: [{ producto_id: 1, cantidad: 0 }] }, 'INVALID_QUANTITY'],
    [{ items: [{ producto_id: 1, cantidad: -2 }] }, 'INVALID_QUANTITY'],
    [{ items: [{ producto_id: 1, cantidad: 1.5 }] }, 'INVALID_QUANTITY'],
    [{ items: [{ producto_id: 1, cantidad: '2' }] }, 'INVALID_QUANTITY'],
    [{ items: [{ producto_id: 1, cantidad: 101 }] }, 'INVALID_QUANTITY'],
    [{ items: [{ producto_id: 1, cantidad: 60 }, { producto_id: 1, cantidad: 60 }] }, 'INVALID_QUANTITY'],
    [{ items: [{ producto_id: 'abc', cantidad: 1 }] }, 'INVALID_ITEM'],
    [{ items: [{ producto_id: 0, cantidad: 1 }] }, 'INVALID_ITEM'],
    [{ items: [null] }, 'INVALID_ITEM'],
  ];
  for (const [override, code] of casos) {
    const res = await crearPedido(override);
    assert.equal(res.status, 400, JSON.stringify(override));
    assert.equal(res.body.code, code, JSON.stringify(override));
  }
  assert.equal(countPedidos(), p0);

  // Cantidad límite 1 y 100 son válidas; líneas repetidas se suman en una sola
  assert.equal((await crearPedido({ items: [{ producto_id: 5, cantidad: 100 }] })).status, 201);
  const merged = await crearPedido({ items: [{ producto_id: 1, cantidad: 1 }, { producto_id: 1, cantidad: 2 }] });
  assert.equal(merged.status, 201);
  assert.equal(merged.body.data.pedido.items.length, 1);
  assert.equal(merged.body.data.pedido.items[0].cantidad, 3);
  assert.equal(merged.body.data.pedido.total, 3 * 6990);
});

test('validaciones de tipo de entrega, delivery, costo de envío, pago y cliente', async () => {
  const p0 = countPedidos();
  const malos = [
    [{ tipo_entrega: 'volando' }, 'INVALID_DELIVERY_TYPE'],
    [{ tipo_entrega: undefined }, 'INVALID_DELIVERY_TYPE'],
    [{ tipo_entrega: 'delivery' }, 'ADDRESS_REQUIRED'],
    [{ tipo_entrega: 'delivery', direccion_entrega: '   ' }, 'ADDRESS_REQUIRED'],
    [{ tipo_entrega: 'delivery', direccion_entrega: 'Av. Siempre Viva 742', costo_envio: -1 }, 'INVALID_SHIPPING_COST'],
    [{ tipo_entrega: 'delivery', direccion_entrega: 'Av. Siempre Viva 742', costo_envio: 1500.5 }, 'INVALID_SHIPPING_COST'],
    [{ tipo_entrega: 'delivery', direccion_entrega: 'Av. Siempre Viva 742', costo_envio: '1500' }, 'INVALID_SHIPPING_COST'],
    [{ metodo_pago: 'bitcoin' }, 'INVALID_PAYMENT_METHOD'],
    [{ pagado: 'si' }, 'INVALID_PAID_FLAG'],
    [{ cliente_telefono: 'llamar-me' }, 'INVALID_PHONE'],
    [{ notas: 'x'.repeat(501) }, 'VALIDATION_ERROR'],
  ];
  for (const [override, code] of malos) {
    const res = await crearPedido(override);
    assert.equal(res.status, 400, JSON.stringify(override));
    assert.equal(res.body.code, code, JSON.stringify(override));
  }
  assert.equal(countPedidos(), p0);

  // Delivery válido: total = ítems + envío
  const delivery = await crearPedido({
    tipo_entrega: 'delivery',
    direccion_entrega: 'Av. Siempre Viva 742',
    costo_envio: 2000,
    cliente_nombre: 'Marge',
    cliente_telefono: '+56 9 1234 5678',
    metodo_pago: 'transferencia',
    pagado: true,
    notas: 'sin cebollín',
    items: [{ producto_id: 1, cantidad: 1 }, { producto_id: 6, cantidad: 2 }],
  });
  assert.equal(delivery.status, 201);
  const d = delivery.body.data.pedido;
  assert.equal(d.total, 6990 + 2 * 4490 + 2000);
  assert.equal(d.costo_envio, 2000);
  assert.equal(d.direccion_entrega, 'Av. Siempre Viva 742');
  assert.equal(d.metodo_pago, 'transferencia');
  assert.equal(d.pagado, true);
  assert.equal(d.notas, 'sin cebollín');
  assert.equal(d.cliente_nombre, 'Marge');

  // Delivery sin costo de envío indicado -> 0
  const sinEnvio = await crearPedido({ tipo_entrega: 'delivery', direccion_entrega: 'Calle Falsa 123' });
  assert.equal(sinEnvio.body.data.pedido.costo_envio, 0);

  // Retiro/local: dirección y envío enviados se descartan
  const retiro = await crearPedido({
    tipo_entrega: 'local',
    direccion_entrega: 'Calle Falsa 123',
    costo_envio: 5000,
    cliente_nombre: '',
  });
  assert.equal(retiro.status, 201);
  assert.equal(retiro.body.data.pedido.costo_envio, 0);
  assert.equal(retiro.body.data.pedido.direccion_entrega, '');
  assert.equal(retiro.body.data.pedido.total, 6990);
  assert.equal(retiro.body.data.pedido.cliente_nombre, 'Cliente');
  assert.equal(retiro.body.data.pedido.metodo_pago, 'efectivo');
});

test('numero_orden es correlativo por día y reinicia al día siguiente', async () => {
  const a = await crearPedido();
  const b = await crearPedido();
  assert.equal(b.body.data.pedido.numero_orden, a.body.data.pedido.numero_orden + 1);

  // Se simula que todos los pedidos existentes son de ayer: hoy vuelve a empezar en 1
  db.prepare("UPDATE pedidos SET creado_en = datetime(creado_en, '-1 day')").run();
  const hoy1 = await crearPedido();
  const hoy2 = await crearPedido();
  assert.equal(hoy1.body.data.pedido.numero_orden, 1);
  assert.equal(hoy2.body.data.pedido.numero_orden, 2);

  // El índice único (día, número) impide duplicados incluso por error de programación
  assert.throws(() => {
    db.prepare(
      `INSERT INTO pedidos (numero_orden, cliente_nombre, tipo_entrega, total, metodo_pago, estado)
       VALUES (1, 'dup', 'retiro', 0, 'efectivo', 'pendiente')`
    ).run();
  }, /UNIQUE/);
});

// ---------- Lectura y filtros ----------

test('listado con filtros, detalle por id y rutas de lectura para todos los roles', async () => {
  const hoy = new Date();
  const fechaHoy = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

  await crearPedido({ tipo_entrega: 'delivery', direccion_entrega: 'Calle Filtro 99' });

  for (const rol of ['admin', 'cajero', 'cocina']) {
    const res = await api('GET', '/pedidos', { token: tokens[rol] });
    assert.equal(res.status, 200, rol);
    assert.ok(res.body.data.pedidos.length > 0);
    assert.ok(Array.isArray(res.body.data.pedidos[0].items));
    assert.ok(res.body.data.pedidos[0].items.length > 0);
  }

  const deliveries = await api('GET', '/pedidos?tipo_entrega=delivery', { token: tokens.cajero });
  assert.ok(deliveries.body.data.pedidos.length >= 1);
  assert.ok(deliveries.body.data.pedidos.every((p) => p.tipo_entrega === 'delivery'));

  const pendientes = await api('GET', '/pedidos?estado=pendiente', { token: tokens.cajero });
  assert.ok(pendientes.body.data.pedidos.every((p) => p.estado === 'pendiente'));

  const deHoy = await api('GET', `/pedidos?fecha=${fechaHoy}`, { token: tokens.cajero });
  assert.ok(deHoy.body.data.pedidos.every((p) => p.creado_en.startsWith(fechaHoy)));

  const sinDatos = await api('GET', '/pedidos?fecha=2001-01-01', { token: tokens.cajero });
  assert.equal(sinDatos.body.data.pedidos.length, 0);

  const limitado = await api('GET', '/pedidos?limit=2', { token: tokens.cajero });
  assert.equal(limitado.body.data.pedidos.length, 2);

  const combinado = await api('GET', `/pedidos?estado=pendiente&tipo_entrega=delivery&fecha=${fechaHoy}`, { token: tokens.cajero });
  assert.equal(combinado.status, 200);

  // Más recientes primero
  const ids = deHoy.body.data.pedidos.map((p) => p.id);
  assert.deepEqual(ids, [...ids].sort((x, y) => y - x));

  // Detalle por id
  const uno = await api('GET', `/pedidos/${ids[0]}`, { token: tokens.cocina });
  assert.equal(uno.status, 200);
  assert.equal(uno.body.data.pedido.id, ids[0]);
  assert.equal((await api('GET', '/pedidos/999999', { token: tokens.cajero })).status, 404);
  assert.equal((await api('GET', '/pedidos/abc', { token: tokens.cajero })).status, 400);

  // Filtros inválidos o maliciosos -> 400
  const invalidos = [
    '?estado=inventado',
    '?tipo_entrega=x',
    '?fecha=19-12-2026',
    '?fecha=2026-13-45',
    '?limit=0',
    '?limit=99999',
    "?estado=pendiente'%20OR%20'1'='1",
    '?fecha=2026-12-19;DROP%20TABLE%20pedidos',
  ];
  for (const q of invalidos) {
    assert.equal((await api('GET', `/pedidos${q}`, { token: tokens.cajero })).status, 400, q);
  }
  assert.ok(countPedidos() > 0, 'la tabla sigue intacta');
});

test('cocina: solo pedidos activos (pendiente, en preparación, listo) en orden FIFO', async () => {
  const a = (await crearPedido({ notas: 'primero' })).body.data.pedido;
  const b = (await crearPedido({ notas: 'segundo' })).body.data.pedido;
  const c = (await crearPedido({ notas: 'tercero' })).body.data.pedido;
  const d = (await crearPedido({ notas: 'cuarto' })).body.data.pedido;
  const e = (await crearPedido({ notas: 'quinto' })).body.data.pedido;

  // b -> en preparación; c -> cancelado; d -> entregado (pasando por todo el flujo)
  await api('PATCH', `/pedidos/${b.id}/estado`, { token: tokens.cocina, body: { estado: 'en_preparacion' } });
  await api('PATCH', `/pedidos/${c.id}/estado`, { token: tokens.cajero, body: { estado: 'cancelado' } });
  await api('PATCH', `/pedidos/${d.id}/estado`, { token: tokens.cocina, body: { estado: 'en_preparacion' } });
  await api('PATCH', `/pedidos/${d.id}/estado`, { token: tokens.cocina, body: { estado: 'listo' } });
  await api('PATCH', `/pedidos/${d.id}/estado`, { token: tokens.cajero, body: { estado: 'entregado' } });
  // e queda 'listo' (visible para entregar)
  await api('PATCH', `/pedidos/${e.id}/estado`, { token: tokens.cocina, body: { estado: 'en_preparacion' } });
  await api('PATCH', `/pedidos/${e.id}/estado`, { token: tokens.cocina, body: { estado: 'listo' } });

  for (const rol of ['admin', 'cajero', 'cocina']) {
    const res = await api('GET', '/pedidos/cocina', { token: tokens[rol] });
    assert.equal(res.status, 200, rol);
    const lista = res.body.data.pedidos;
    assert.ok(lista.every((p) => ['pendiente', 'en_preparacion', 'listo'].includes(p.estado)));
    const ids = lista.map((p) => p.id);
    assert.ok(ids.includes(a.id) && ids.includes(b.id) && ids.includes(e.id));
    assert.ok(!ids.includes(c.id), 'cancelado no aparece');
    assert.ok(!ids.includes(d.id), 'entregado no aparece');
    // FIFO: orden ascendente por creación
    const horas = lista.map((p) => `${p.creado_en}#${String(p.id).padStart(8, '0')}`);
    assert.deepEqual(horas, [...horas].sort());
    assert.ok(lista.find((p) => p.id === a.id).items[0].producto_nombre);
  }
});

// ---------- Flujo de estados ----------

test('transiciones de estado válidas, inválidas y permisos por rol', async () => {
  const id = (await crearPedido()).body.data.pedido.id;
  const patch = (estado, rol) => api('PATCH', `/pedidos/${id}/estado`, { token: tokens[rol], body: { estado } });

  // Saltarse pasos -> 409
  assert.equal((await patch('listo', 'cocina')).status, 409);
  assert.equal((await patch('entregado', 'cajero')).status, 409);
  assert.equal((await patch('pendiente', 'admin')).status, 409);

  // Permisos por rol (el 403 prevalece sobre la validez de la transición)
  assert.equal((await patch('en_preparacion', 'cajero')).status, 403);
  assert.equal((await patch('cancelado', 'cocina')).status, 403);
  assert.equal((await patch('entregado', 'cocina')).status, 403);

  // Datos inválidos
  assert.equal((await patch('volando', 'admin')).status, 400);
  assert.equal((await api('PATCH', `/pedidos/${id}/estado`, { token: tokens.admin, body: {} })).status, 400);
  assert.equal((await api('PATCH', '/pedidos/999999/estado', { token: tokens.admin, body: { estado: 'listo' } })).status, 404);
  assert.equal((await api('PATCH', '/pedidos/abc/estado', { token: tokens.admin, body: { estado: 'listo' } })).status, 400);

  // Flujo feliz
  const prep = await patch('en_preparacion', 'cocina');
  assert.equal(prep.status, 200);
  assert.equal(prep.body.data.pedido.estado, 'en_preparacion');
  assert.equal((await patch('en_preparacion', 'cocina')).status, 409, 'repetir el mismo estado no es válido');

  assert.equal((await patch('entregado', 'cajero')).status, 409, 'no se entrega algo que no está listo');
  const listo = await patch('listo', 'cocina');
  assert.equal(listo.body.data.pedido.estado, 'listo');

  assert.equal((await patch('cancelado', 'cajero')).status, 409, 'un pedido listo ya no se puede cancelar');
  assert.equal((await patch('entregado', 'cocina')).status, 403);
  const entregado = await patch('entregado', 'cajero');
  assert.equal(entregado.status, 200);
  assert.equal(entregado.body.data.pedido.estado, 'entregado');

  // Estado final: nada más es posible, ni siquiera para admin
  for (const estado of ['pendiente', 'en_preparacion', 'listo', 'cancelado']) {
    assert.equal((await patch(estado, 'admin')).status, 409, estado);
  }
});

test('cancelación: solo desde pendiente o en preparación, solo admin/cajero; cancelado es final', async () => {
  const desdePendiente = (await crearPedido()).body.data.pedido.id;
  const r1 = await api('PATCH', `/pedidos/${desdePendiente}/estado`, { token: tokens.cajero, body: { estado: 'cancelado' } });
  assert.equal(r1.status, 200);
  assert.equal(r1.body.data.pedido.estado, 'cancelado');

  const enPrep = (await crearPedido()).body.data.pedido.id;
  await api('PATCH', `/pedidos/${enPrep}/estado`, { token: tokens.cocina, body: { estado: 'en_preparacion' } });
  const r2 = await api('PATCH', `/pedidos/${enPrep}/estado`, { token: tokens.admin, body: { estado: 'cancelado' } });
  assert.equal(r2.status, 200);

  for (const estado of ['pendiente', 'en_preparacion', 'listo', 'entregado', 'cancelado']) {
    const res = await api('PATCH', `/pedidos/${desdePendiente}/estado`, { token: tokens.admin, body: { estado } });
    assert.equal(res.status, 409, `cancelado -> ${estado}`);
  }
});

// ---------- Pago ----------

test('pago: marcar pagado y cambiar método (admin/cajero); cocina 403; validaciones', async () => {
  const id = (await crearPedido()).body.data.pedido.id;
  const patch = (body, rol = 'cajero') => api('PATCH', `/pedidos/${id}/pago`, { token: tokens[rol], body });

  assert.equal((await patch({ pagado: true }, 'cocina')).status, 403);

  const pagado = await patch({ pagado: true, metodo_pago: 'debito' });
  assert.equal(pagado.status, 200);
  assert.equal(pagado.body.data.pedido.pagado, true);
  assert.equal(pagado.body.data.pedido.metodo_pago, 'debito');

  // Cambios parciales no pisan el otro campo
  const soloMetodo = await patch({ metodo_pago: 'credito' }, 'admin');
  assert.equal(soloMetodo.body.data.pedido.metodo_pago, 'credito');
  assert.equal(soloMetodo.body.data.pedido.pagado, true);

  const soloPagado = await patch({ pagado: false });
  assert.equal(soloPagado.body.data.pedido.pagado, false);
  assert.equal(soloPagado.body.data.pedido.metodo_pago, 'credito');

  assert.equal((await patch({})).status, 400);
  assert.equal((await patch({ pagado: 'si' })).status, 400);
  assert.equal((await patch({ metodo_pago: 'cheque' })).status, 400);
  assert.equal((await api('PATCH', '/pedidos/999999/pago', { token: tokens.cajero, body: { pagado: true } })).status, 404);

  // Un pedido cancelado no admite cambios de pago
  await api('PATCH', `/pedidos/${id}/estado`, { token: tokens.cajero, body: { estado: 'cancelado' } });
  const cancelado = await patch({ pagado: true });
  assert.equal(cancelado.status, 409);
  assert.equal(cancelado.body.code, 'ORDER_CANCELLED');
});

// ---------- Concurrencia ----------

test('pedidos simultáneos reciben números de orden distintos y consecutivos', async () => {
  db.prepare("UPDATE pedidos SET creado_en = datetime(creado_en, '-1 day')").run();
  const resultados = await Promise.all(Array.from({ length: 10 }, () => crearPedido()));
  assert.ok(resultados.every((r) => r.status === 201));
  const numeros = resultados.map((r) => r.body.data.pedido.numero_orden).sort((x, y) => x - y);
  assert.deepEqual(numeros, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});
