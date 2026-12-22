/**
 * Pruebas de integración de los reportes analíticos:
 * dashboard, productos/extras, operación (caja + insumos) y exportación CSV.
 * Usan una base SQLite temporal (nunca tocan data/sushi_pos.db).
 * Ejecutar con:  npm test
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

const FECHA = '2026-12-19';
const FECHA_ANTERIOR = '2026-12-18';

let server;
let base;
const tokens = {};
const pedidos = {};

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

async function crearPedido(body) {
  const res = await api('POST', '/pedidos', {
    token: tokens.cajero,
    body: { tipo_entrega: 'retiro', ...body },
  });
  assert.equal(res.status, 201, `crear pedido: ${JSON.stringify(res.body)}`);
  return res.body.data.pedido;
}

async function cancelarPedido(id) {
  const res = await api('PATCH', `/pedidos/${id}/estado`, {
    token: tokens.cajero,
    body: { estado: 'cancelado' },
  });
  assert.equal(res.status, 200, `cancelar pedido ${id}`);
}

function fijarFechaPedido(id, timestamp) {
  db.prepare('UPDATE pedidos SET creado_en = ? WHERE id = ?').run(timestamp, id);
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

test('reportes analíticos son solo admin: sin token 401; cajero y cocina 403', async () => {
  const rutas = [
    ['GET', `/reportes/dashboard?desde=${FECHA}&hasta=${FECHA}`],
    ['GET', `/reportes/productos-extras?desde=${FECHA}&hasta=${FECHA}`],
    ['GET', `/reportes/operacion?desde=${FECHA}&hasta=${FECHA}`],
    ['GET', `/reportes/exportar-csv?desde=${FECHA}&hasta=${FECHA}`],
  ];

  for (const [method, url] of rutas) {
    const sinToken = await api(method, url);
    assert.equal(sinToken.status, 401, `sin token ${url}`);
    for (const rol of ['cajero', 'cocina']) {
      const res = await api(method, url, { token: tokens[rol] });
      assert.equal(res.status, 403, `${rol} ${url}`);
      assert.equal(res.body.code, 'FORBIDDEN_ROLE', `${rol} ${url}`);
    }
  }
});

// ---------- Validaciones ----------

test('reportes analíticos validan fechas, rangos y límites antes de consultar', async () => {
  const t = tokens.admin;

  for (const ruta of ['dashboard', 'productos-extras', 'operacion', 'exportar-csv']) {
    const res = await api('GET', `/reportes/${ruta}?desde=2026-02-30&hasta=${FECHA}`, { token: t });
    assert.equal(res.status, 400, ruta);
    assert.equal(res.body.code, 'INVALID_DATE', ruta);

    const invertido = await api('GET', `/reportes/${ruta}?desde=2026-12-20&hasta=${FECHA}`, {
      token: t,
    });
    assert.equal(invertido.status, 400, `${ruta} invertido`);
    assert.equal(invertido.body.code, 'INVALID_DATE_RANGE', `${ruta} invertido`);
  }

  const rangoLargo = await api('GET', `/reportes/dashboard?desde=2024-01-01&hasta=${FECHA}`, {
    token: t,
  });
  assert.equal(rangoLargo.status, 400);
  assert.equal(rangoLargo.body.code, 'INVALID_DATE_RANGE');

  for (const ruta of ['productos-extras', 'operacion']) {
    for (const limite of ['0', '51', 'abc', '1.5', '-2']) {
      const res = await api(
        'GET',
        `/reportes/${ruta}?desde=${FECHA}&hasta=${FECHA}&limite=${limite}`,
        { token: t }
      );
      assert.equal(res.status, 400, `${ruta} limite=${limite}`);
      assert.equal(res.body.code, 'INVALID_FILTER', `${ruta} limite=${limite}`);
    }
  }
});

// ---------- Dashboard, productos/extras y CSV ----------

test('dashboard: totales, comparativa con periodo previo, desgloses y horas sin movimiento', async () => {
  const t = tokens.admin;

  // Catálogo de prueba: dos extras asociados a productos distintos
  const extraA = await api('POST', '/catalogo/extras', {
    token: t,
    body: { nombre: 'Queso Crema', precio: 500 },
  });
  assert.equal(extraA.status, 201);
  const extraAId = extraA.body.data.extra.id;

  const extraB = await api('POST', '/catalogo/extras', {
    token: t,
    body: { nombre: 'Palta', precio: 300 },
  });
  assert.equal(extraB.status, 201);
  const extraBId = extraB.body.data.extra.id;

  const asocA = await api('PUT', '/catalogo/productos/1/extras', {
    token: t,
    body: { extra_ids: [extraAId] },
  });
  assert.equal(asocA.status, 200);
  const asocB = await api('PUT', '/catalogo/productos/4/extras', {
    token: t,
    body: { extra_ids: [extraBId] },
  });
  assert.equal(asocB.status, 200);

  // p1: 2 x producto 1 ($6.990) + 1 extra Queso Crema ($500) = 2 * 7.490 = 14.980
  pedidos.p1 = await crearPedido({
    cliente_nombre: 'Válido 1',
    metodo_pago: 'efectivo',
    pagado: true,
    items: [{ producto_id: 1, cantidad: 2, extra_ids: [extraAId] }],
  });
  assert.equal(pedidos.p1.total, 14980);

  // p2: delivery con envío $2.000 + producto 4 ($4.290) + extra Palta ($300) = 6.590
  pedidos.p2 = await crearPedido({
    cliente_nombre: 'Válido 2',
    tipo_entrega: 'delivery',
    direccion_entrega: 'Av. Providencia 123',
    costo_envio: 2000,
    metodo_pago: 'debito',
    pagado: true,
    items: [{ producto_id: 4, cantidad: 1, extra_ids: [extraBId] }],
  });
  assert.equal(pedidos.p2.total, 6590);

  // p3: 2 x producto 4 (sin extras) = 8.580
  pedidos.p3 = await crearPedido({
    cliente_nombre: 'Válido 3',
    tipo_entrega: 'local',
    metodo_pago: 'transferencia',
    pagado: true,
    items: [{ producto_id: 4, cantidad: 2 }],
  });
  assert.equal(pedidos.p3.total, 8580);

  // p4: pedido cancelado que no debe aportar a ningún total
  pedidos.p4 = await crearPedido({
    cliente_nombre: 'Cancelado',
    metodo_pago: 'efectivo',
    pagado: true,
    items: [{ producto_id: 1, cantidad: 5, extra_ids: [extraAId] }],
  });
  assert.equal(pedidos.p4.total, 37450);
  await cancelarPedido(pedidos.p4.id);

  // p5: pedido del día anterior, usado para la comparativa
  pedidos.p5 = await crearPedido({
    cliente_nombre: 'Día anterior',
    metodo_pago: 'credito',
    pagado: true,
    items: [{ producto_id: 6, cantidad: 1 }],
  });
  assert.equal(pedidos.p5.total, 4490);

  // Fechas deterministas
  fijarFechaPedido(pedidos.p1.id, `${FECHA} 12:15:00`);
  fijarFechaPedido(pedidos.p2.id, `${FECHA} 13:45:00`);
  fijarFechaPedido(pedidos.p3.id, `${FECHA} 13:10:00`);
  fijarFechaPedido(pedidos.p4.id, `${FECHA} 14:00:00`);
  fijarFechaPedido(pedidos.p5.id, `${FECHA_ANTERIOR} 20:00:00`);

  const res = await api('GET', `/reportes/dashboard?desde=${FECHA}&hasta=${FECHA}`, { token: t });
  assert.equal(res.status, 200);
  const d = res.body.data;

  assert.equal(d.desde, FECHA);
  assert.equal(d.hasta, FECHA);
  assert.equal(d.dias, 1);
  assert.equal(d.total_vendido, 14980 + 6590 + 8580);
  assert.equal(d.pedidos_validos, 3);
  assert.equal(d.pedidos_cancelados, 1);
  assert.equal(d.monto_cancelado, 37450);
  assert.equal(d.ticket_promedio, 10050);
  assert.equal(d.total_extras, 1000 + 300);

  // Comparativa contra el día anterior
  assert.deepEqual(d.comparativa.periodo_anterior, {
    desde: FECHA_ANTERIOR,
    hasta: FECHA_ANTERIOR,
  });
  assert.equal(d.comparativa.total_anterior, 4490);
  assert.equal(
    d.comparativa.variacion_porcentual,
    Math.round(((30150 - 4490) / 4490) * 1000) / 10
  );

  // Desglose por método de pago (sin el pedido cancelado)
  assert.deepEqual(
    d.por_metodo_pago.map((m) => ({ metodo_pago: m.metodo_pago, pedidos: m.pedidos, total: m.total })),
    [
      { metodo_pago: 'efectivo', pedidos: 1, total: 14980 },
      { metodo_pago: 'transferencia', pedidos: 1, total: 8580 },
      { metodo_pago: 'debito', pedidos: 1, total: 6590 },
    ]
  );
  assert.equal(d.por_metodo_pago.reduce((acc, m) => acc + m.total, 0), d.total_vendido);

  // Desglose por tipo de entrega (delivery incluye el costo de envío)
  assert.deepEqual(
    d.por_tipo_entrega.map((x) => ({ tipo_entrega: x.tipo_entrega, pedidos: x.pedidos, total: x.total })),
    [
      { tipo_entrega: 'retiro', pedidos: 1, total: 14980 },
      { tipo_entrega: 'local', pedidos: 1, total: 8580 },
      { tipo_entrega: 'delivery', pedidos: 1, total: 6590 },
    ]
  );

  // Horas: siempre 24 posiciones (0-23), incluidas las horas sin ventas
  assert.equal(d.por_hora.length, 24);
  assert.deepEqual(d.por_hora[12], { hora: 12, pedidos: 1, total: 14980 });
  assert.deepEqual(d.por_hora[13], { hora: 13, pedidos: 2, total: 6590 + 8580 });
  assert.deepEqual(d.por_hora[14], { hora: 14, pedidos: 0, total: 0 });
  assert.equal(d.por_hora.reduce((acc, h) => acc + h.total, 0), d.total_vendido);
});

test('productos-extras: ranking de productos, categorías y extras con y sin límite', async () => {
  const t = tokens.admin;
  const res = await api(
    'GET',
    `/reportes/productos-extras?desde=${FECHA}&hasta=${FECHA}&limite=10`,
    { token: t }
  );
  assert.equal(res.status, 200);
  const data = res.body.data;
  assert.equal(data.desde, FECHA);
  assert.equal(data.hasta, FECHA);
  assert.equal(data.limite, 10);

  // Ranking por cantidad; ingresos de producto no incluyen extras (se reportan aparte)
  assert.deepEqual(
    data.top_productos.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      cantidad: p.cantidad,
      ingresos: p.ingresos,
    })),
    [
      { id: 4, nombre: 'Handroll Camarón Queso Palta', cantidad: 3, ingresos: 12870 },
      { id: 1, nombre: 'Acevichado Roll (10 cortes)', cantidad: 2, ingresos: 13980 },
    ]
  );

  assert.deepEqual(
    data.por_categoria.map((c) => ({ categoria: c.categoria, cantidad: c.cantidad, ingresos: c.ingresos })),
    [
      { categoria: 'Rolls Especiales', cantidad: 2, ingresos: 13980 },
      { categoria: 'Handrolls & Calientes', cantidad: 3, ingresos: 12870 },
    ]
  );

  assert.deepEqual(
    data.top_extras.map((e) => ({ nombre_extra: e.nombre_extra, cantidad: e.cantidad, ingresos: e.ingresos })),
    [
      { nombre_extra: 'Queso Crema', cantidad: 2, ingresos: 1000 },
      { nombre_extra: 'Palta', cantidad: 1, ingresos: 300 },
    ]
  );

  // Límite 1 solo recorta rankings, no el desglose por categoría
  const limitado = await api(
    'GET',
    `/reportes/productos-extras?desde=${FECHA}&hasta=${FECHA}&limite=1`,
    { token: t }
  );
  assert.equal(limitado.status, 200);
  assert.equal(limitado.body.data.top_productos.length, 1);
  assert.equal(limitado.body.data.top_productos[0].id, 4);
  assert.equal(limitado.body.data.top_extras.length, 1);
  assert.equal(limitado.body.data.top_extras[0].nombre_extra, 'Queso Crema');
  assert.equal(limitado.body.data.por_categoria.length, 2);

  // Rango sin datos: rankings vacíos
  const vacio = await api(
    'GET',
    '/reportes/productos-extras?desde=2026-12-20&hasta=2026-12-20',
    { token: t }
  );
  assert.equal(vacio.status, 200);
  assert.deepEqual(vacio.body.data.top_productos, []);
  assert.deepEqual(vacio.body.data.por_categoria, []);
  assert.deepEqual(vacio.body.data.top_extras, []);
});

test('exportar CSV: cabecera, BOM UTF-8, CRLF, orden y exclusión de fechas fuera de rango', async () => {
  const res = await fetch(`${base}/reportes/exportar-csv?desde=${FECHA}&hasta=${FECHA}`, {
    headers: { Authorization: `Bearer ${tokens.admin}` },
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^text\/csv;\s*charset=utf-8/i);
  assert.equal(
    res.headers.get('content-disposition'),
    'attachment; filename="reporte-ventas.csv"'
  );

  const buffer = Buffer.from(await res.arrayBuffer());
  // BOM UTF-8 para que Excel reconozca los acentos
  assert.deepEqual([...buffer.subarray(0, 3)], [0xef, 0xbb, 0xbf]);

  const texto = buffer.toString('utf8');
  assert.equal(texto[0], '\uFEFF');
  assert.ok(texto.includes('\r\n'));

  const lineas = texto.replace(/^\uFEFF/, '').split('\r\n');
  assert.equal(lineas[lineas.length - 1], '', 'debe terminar con CRLF');

  const filas = lineas.slice(0, -1);
  assert.equal(
    filas[0],
    'id,fecha,hora,estado,tipo_entrega,metodo_pago,total,monto_pagado,vuelto'
  );
  assert.equal(filas.length, 1 + 4, 'cabecera + 4 pedidos del día (incluye el cancelado)');

  // Orden cronológico: p1 12:15, p3 13:10, p2 13:45, p4(cancelado) 14:00; p5 es de otro día
  assert.deepEqual(filas.slice(1), [
    `${pedidos.p1.id},${FECHA},12:15:00,pendiente,retiro,efectivo,14980,,`,
    `${pedidos.p3.id},${FECHA},13:10:00,pendiente,local,transferencia,8580,,`,
    `${pedidos.p2.id},${FECHA},13:45:00,pendiente,delivery,debito,6590,,`,
    `${pedidos.p4.id},${FECHA},14:00:00,cancelado,retiro,efectivo,37450,,`,
  ]);
  for (const fila of filas) {
    assert.equal(fila.split(',').length, 9, `cada fila debe tener 9 columnas: ${fila}`);
  }
  assert.ok(!texto.includes(String(pedidos.p5.id) + `,${FECHA_ANTERIOR}`));
});

// ---------- Operación ----------

test('operación: integra turnos cerrados y movimientos de insumos del rango', async () => {
  const t = tokens.admin;

  // Insumo con movimientos: entrada 1000, salida 250, salida 150, ajuste 500
  const insumoRes = await api('POST', '/insumos', {
    token: t,
    body: { nombre: 'Salmón', unidad: 'g', stock_actual: 0, stock_minimo: 100 },
  });
  assert.equal(insumoRes.status, 201);
  const insumoId = insumoRes.body.data.insumo.id;

  const movimientos = [
    { tipo: 'entrada', cantidad: 1000, motivo: 'Compra proveedor' },
    { tipo: 'salida', cantidad: 250, motivo: 'Preparación' },
    { tipo: 'salida', cantidad: 150, motivo: 'Merma' },
    { tipo: 'ajuste', cantidad: 500, motivo: 'Conteo físico' },
  ];
  for (const mov of movimientos) {
    const r = await api('POST', `/insumos/${insumoId}/movimientos`, { token: t, body: mov });
    assert.equal(r.status, 201, JSON.stringify(r.body));
  }
  db.prepare('UPDATE movimientos_insumo SET creado_en = ? WHERE insumo_id = ?').run(
    `${FECHA} 10:00:00`,
    insumoId
  );

  // Turno de caja cerrado con cuadratura exacta
  const apertura = await api('POST', '/caja/abrir', {
    token: tokens.cajero,
    body: { monto_inicial: 10000, observaciones: 'Turno prueba' },
  });
  assert.equal(apertura.status, 201);
  const turnoId = apertura.body.data.turno.id;

  const ingreso = await api('POST', '/caja/movimientos', {
    token: tokens.cajero,
    body: { tipo: 'ingreso', monto: 2000, motivo: 'Cambio' },
  });
  assert.equal(ingreso.status, 201);

  const egreso = await api('POST', '/caja/movimientos', {
    token: t,
    body: { tipo: 'egreso', monto: 500, motivo: 'Hielo' },
  });
  assert.equal(egreso.status, 201);

  const cierre = await api('POST', '/caja/cerrar', {
    token: tokens.cajero,
    body: { efectivo_contado: 11500 },
  });
  assert.equal(cierre.status, 200);
  assert.equal(cierre.body.data.turno.diferencia, 0);

  // Ubicar apertura y cierre en la fecha de prueba
  db.prepare('UPDATE turnos_caja SET abierto_en = ?, cerrado_en = ? WHERE id = ?').run(
    `${FECHA} 09:00:00`,
    `${FECHA} 18:00:00`,
    turnoId
  );

  const res = await api(
    'GET',
    `/reportes/operacion?desde=${FECHA}&hasta=${FECHA}&limite=5`,
    { token: t }
  );
  assert.equal(res.status, 200);
  const data = res.body.data;
  assert.equal(data.desde, FECHA);
  assert.equal(data.hasta, FECHA);

  assert.equal(data.caja.turnos_cerrados, 1);
  assert.equal(data.caja.total_diferencia, 0);
  assert.equal(data.caja.turnos_con_faltante, 0);
  assert.equal(data.caja.turnos_con_sobrante, 0);
  assert.equal(data.caja.turnos.length, 1);

  const turno = data.caja.turnos[0];
  assert.equal(turno.id, turnoId);
  assert.equal(turno.usuario_apertura, 'Caja Principal');
  assert.equal(turno.usuario_cierre, 'Caja Principal');
  assert.equal(turno.monto_inicial, 10000);
  assert.equal(turno.total_ventas_efectivo, 0);
  assert.equal(turno.total_ingresos, 2000);
  assert.equal(turno.total_egresos, 500);
  assert.equal(turno.efectivo_esperado, 11500);
  assert.equal(turno.efectivo_contado, 11500);
  assert.equal(turno.diferencia, 0);

  const porTipo = Object.fromEntries(
    data.movimientos_insumos.resumen.map((r) => [r.tipo, r.movimientos])
  );
  assert.deepEqual(porTipo, { entrada: 1, salida: 2, ajuste: 1 });

  const topSalidas = data.movimientos_insumos.top_salidas;
  assert.equal(topSalidas.length, 1);
  assert.equal(topSalidas[0].insumo_id, insumoId);
  assert.equal(topSalidas[0].nombre, 'Salmón');
  assert.equal(topSalidas[0].unidad, 'g');
  assert.equal(topSalidas[0].movimientos, 2);
  assert.equal(topSalidas[0].cantidad, 400);

  // Rango sin datos: totales en cero y listados vacíos
  const vacio = await api(
    'GET',
    '/reportes/operacion?desde=2026-12-20&hasta=2026-12-20',
    { token: t }
  );
  assert.equal(vacio.status, 200);
  assert.equal(vacio.body.data.caja.turnos_cerrados, 0);
  assert.deepEqual(vacio.body.data.caja.turnos, []);
  assert.deepEqual(vacio.body.data.movimientos_insumos.top_salidas, []);
  assert.deepEqual(
    vacio.body.data.movimientos_insumos.resumen.map((r) => r.movimientos),
    [0, 0, 0]
  );
});
