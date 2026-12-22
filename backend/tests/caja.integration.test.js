/**
 * Pruebas de integración del módulo Caja: permisos, turnos, movimientos de efectivo,
 * ventas en efectivo del turno y cierre con cuadratura.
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
let turnoId;
const tokens = {};
const ids = {};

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

async function crearPedido(overrides = {}) {
  return api('POST', '/pedidos', {
    token: tokens.cajero,
    body: { tipo_entrega: 'retiro', items: [{ producto_id: 1, cantidad: 1 }], ...overrides },
  });
}

const q = (sql, ...params) => db.prepare(sql).get(...params);

before(async () => {
  initDatabase();
  await seedDatabase();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
  tokens.admin = await login('admin', 'admin123');
  tokens.cajero = await login('cajero', 'cajero123');
  tokens.cocina = await login('cocina', 'cocina123');
  ids.admin = q("SELECT id FROM usuarios WHERE username = 'admin'").id;
  ids.cajero = q("SELECT id FROM usuarios WHERE username = 'cajero'").id;
});

after(() => {
  server.close();
  closeDatabase();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('permisos de caja: sin token 401; cocina 403 en todo; cajero sin acceso al historial', async () => {
  const rutas = [
    ['GET', '/caja/actual', undefined],
    ['POST', '/caja/abrir', { monto_inicial: 1000 }],
    ['POST', '/caja/movimientos', { tipo: 'ingreso', monto: 1000, motivo: 'Prueba' }],
    ['POST', '/caja/cerrar', { efectivo_contado: 1000 }],
    ['GET', '/caja/historial', undefined],
  ];

  for (const [method, url, body] of rutas) {
    assert.equal((await api(method, url, { body })).status, 401, `sin token ${method} ${url}`);
    const cocina = await api(method, url, { token: tokens.cocina, body });
    assert.equal(cocina.status, 403, `cocina ${method} ${url}`);
    assert.equal(cocina.body.code, 'FORBIDDEN_ROLE');
  }

  // Cajero puede consultar caja actual, pero el historial es solo admin
  assert.equal((await api('GET', '/caja/actual', { token: tokens.cajero })).status, 200);
  const histCajero = await api('GET', '/caja/historial', { token: tokens.cajero });
  assert.equal(histCajero.status, 403);
  assert.equal(histCajero.body.code, 'FORBIDDEN_ROLE');
  assert.equal((await api('GET', '/caja/historial', { token: tokens.admin })).status, 200);

  // Los intentos prohibidos no abrieron ningún turno
  const actual = await api('GET', '/caja/actual', { token: tokens.admin });
  assert.equal(actual.body.data.turno, null);
  assert.equal(q('SELECT COUNT(*) AS c FROM turnos_caja').c, 0);
});

test('sin turno abierto: movimientos y cierre -> 409 NO_OPEN_SHIFT; validaciones de apertura', async () => {
  const t = tokens.cajero;

  const mov = await api('POST', '/caja/movimientos', {
    token: t,
    body: { tipo: 'ingreso', monto: 5000, motivo: 'Cambio' },
  });
  assert.equal(mov.status, 409);
  assert.equal(mov.body.code, 'NO_OPEN_SHIFT');

  const cierre = await api('POST', '/caja/cerrar', { token: t, body: { efectivo_contado: 0 } });
  assert.equal(cierre.status, 409);
  assert.equal(cierre.body.code, 'NO_OPEN_SHIFT');

  assert.equal((await api('POST', '/caja/abrir', { token: t, body: {} })).status, 400);
  assert.equal((await api('POST', '/caja/abrir', { token: t, body: { monto_inicial: null } })).status, 400);
  for (const monto_inicial of [-1, 10.5, '5000']) {
    const res = await api('POST', '/caja/abrir', { token: t, body: { monto_inicial } });
    assert.equal(res.status, 400, JSON.stringify(monto_inicial));
    assert.equal(res.body.code, 'INVALID_AMOUNT', JSON.stringify(monto_inicial));
  }
  assert.equal(
    (await api('POST', '/caja/abrir', { token: t, body: { monto_inicial: 1000, observaciones: 123 } })).status,
    400
  );
  assert.equal(
    (await api('POST', '/caja/abrir', { token: t, body: { monto_inicial: 1000, observaciones: 'x'.repeat(501) } })).status,
    400
  );
  assert.equal(q('SELECT COUNT(*) AS c FROM turnos_caja').c, 0, 'no debe quedar ningún turno tras los errores');
});

test('abrir turno: crea turno único abierto con totales en cero', async () => {
  const abrir = await api('POST', '/caja/abrir', {
    token: tokens.cajero,
    body: { monto_inicial: 50000, observaciones: '  Turno mañana  ' },
  });
  assert.equal(abrir.status, 201);
  const turno = abrir.body.data.turno;
  turnoId = turno.id;
  assert.equal(turno.estado, 'abierta');
  assert.equal(turno.usuario_apertura_id, ids.cajero);
  assert.equal(turno.monto_inicial, 50000);
  assert.equal(turno.observaciones, 'Turno mañana');
  assert.equal(turno.total_ventas_efectivo, 0);
  assert.equal(turno.total_ingresos, 0);
  assert.equal(turno.total_egresos, 0);
  assert.equal(turno.efectivo_esperado, 50000);

  const dup = await api('POST', '/caja/abrir', {
    token: tokens.admin,
    body: { monto_inicial: 1000 },
  });
  assert.equal(dup.status, 409);
  assert.equal(dup.body.code, 'SHIFT_ALREADY_OPEN');

  const actual = await api('GET', '/caja/actual', { token: tokens.cajero });
  assert.equal(actual.status, 200);
  assert.equal(actual.body.data.turno.id, turnoId);
  assert.equal(actual.body.data.turno.efectivo_esperado, 50000);
});

test('movimientos de caja: validaciones, ingreso, egreso y límite de efectivo disponible', async () => {
  const t = tokens.cajero;

  const casos = [
    [{ tipo: 'retiro', monto: 1000, motivo: 'x' }, 400, 'INVALID_MOVEMENT_TYPE'],
    [{ tipo: 'ingreso', monto: 0, motivo: 'x' }, 400, 'INVALID_AMOUNT'],
    [{ tipo: 'ingreso', monto: -10, motivo: 'x' }, 400, 'INVALID_AMOUNT'],
    [{ tipo: 'ingreso', monto: 10.5, motivo: 'x' }, 400, 'INVALID_AMOUNT'],
    [{ tipo: 'ingreso', monto: '1000', motivo: 'x' }, 400, 'INVALID_AMOUNT'],
    [{ tipo: 'ingreso', monto: 1000, motivo: '' }, 400, 'MISSING_REQUIRED_FIELDS'],
    [{ tipo: 'ingreso', monto: 1000, motivo: '   ' }, 400, 'MISSING_REQUIRED_FIELDS'],
    [{ tipo: 'ingreso', monto: 1000, motivo: 123 }, 400, 'VALIDATION_ERROR'],
    [{ tipo: 'ingreso', monto: 1000, motivo: 'x'.repeat(201) }, 400, 'VALIDATION_ERROR'],
  ];
  for (const [body, status, code] of casos) {
    const res = await api('POST', '/caja/movimientos', { token: t, body });
    assert.equal(res.status, status, JSON.stringify(body));
    assert.equal(res.body.code, code, JSON.stringify(body));
  }
  assert.equal((await api('POST', '/caja/movimientos', { token: t, body: {} })).status, 400);

  const ingreso = await api('POST', '/caja/movimientos', {
    token: t,
    body: { tipo: 'ingreso', monto: 10000, motivo: '  Cambio extra  ' },
  });
  assert.equal(ingreso.status, 201);
  assert.equal(ingreso.body.data.movimiento.tipo, 'ingreso');
  assert.equal(ingreso.body.data.movimiento.monto, 10000);
  assert.equal(ingreso.body.data.movimiento.motivo, 'Cambio extra');
  assert.equal(ingreso.body.data.movimiento.usuario_id, ids.cajero);
  assert.equal(ingreso.body.data.turno.total_ingresos, 10000);
  assert.equal(ingreso.body.data.turno.efectivo_esperado, 60000);

  const egreso = await api('POST', '/caja/movimientos', {
    token: tokens.admin,
    body: { tipo: 'egreso', monto: 5000, motivo: 'Compra de hielo' },
  });
  assert.equal(egreso.status, 201);
  assert.equal(egreso.body.data.turno.total_egresos, 5000);
  assert.equal(egreso.body.data.turno.efectivo_esperado, 55000);

  const excesivo = await api('POST', '/caja/movimientos', {
    token: t,
    body: { tipo: 'egreso', monto: 55001, motivo: 'Demasiado' },
  });
  assert.equal(excesivo.status, 409);
  assert.equal(excesivo.body.code, 'INSUFFICIENT_CASH');

  // Rollback: no se registró el egreso rechazado
  const movs = q('SELECT COUNT(*) AS c FROM movimientos_caja WHERE turno_id = ?', turnoId).c;
  assert.equal(movs, 2);
  const actual = await api('GET', '/caja/actual', { token: t });
  assert.equal(actual.body.data.turno.efectivo_esperado, 55000);
});

test('las ventas en efectivo cobradas del turno se suman en vivo; las no cobradas/canceladas no', async () => {
  // Efectivo cobrado: 6.990
  const cobrado = await crearPedido({ metodo_pago: 'efectivo', pagado: true });
  assert.equal(cobrado.status, 201);
  assert.equal(cobrado.body.data.pedido.total, 6990);

  // Efectivo no cobrado: no suma
  assert.equal((await crearPedido({ metodo_pago: 'efectivo', pagado: false })).status, 201);
  // Débito cobrado: no es efectivo
  assert.equal((await crearPedido({ metodo_pago: 'debito', pagado: true })).status, 201);
  // Efectivo cobrado pero luego cancelado: no suma
  const cancelado = await crearPedido({ metodo_pago: 'efectivo', pagado: true });
  assert.equal(cancelado.status, 201);
  assert.equal(
    (await api('PATCH', `/pedidos/${cancelado.body.data.pedido.id}/estado`, {
      token: tokens.cajero,
      body: { estado: 'cancelado' },
    })).status,
    200
  );

  const actual = await api('GET', '/caja/actual', { token: tokens.cajero });
  assert.equal(actual.status, 200);
  const turno = actual.body.data.turno;
  assert.equal(turno.total_ventas_efectivo, 6990);
  assert.equal(turno.total_ingresos, 10000);
  assert.equal(turno.total_egresos, 5000);
  assert.equal(turno.efectivo_esperado, 50000 + 6990 + 10000 - 5000);
});

test('cerrar turno: valida efectivo contado, calcula diferencia y persiste totales', async () => {
  const t = tokens.cajero;

  assert.equal((await api('POST', '/caja/cerrar', { token: t, body: {} })).status, 400);
  assert.equal((await api('POST', '/caja/cerrar', { token: t, body: { efectivo_contado: null } })).status, 400);
  for (const efectivo_contado of [-1, 10.5, '62000']) {
    const res = await api('POST', '/caja/cerrar', { token: t, body: { efectivo_contado } });
    assert.equal(res.status, 400, JSON.stringify(efectivo_contado));
    assert.equal(res.body.code, 'INVALID_AMOUNT', JSON.stringify(efectivo_contado));
  }
  assert.equal(
    (await api('POST', '/caja/cerrar', { token: t, body: { efectivo_contado: 1000, observaciones: 5 } })).status,
    400
  );
  assert.equal(
    (await api('POST', '/caja/cerrar', { token: t, body: { efectivo_contado: 1000, observaciones: 'x'.repeat(501) } })).status,
    400
  );

  const cierre = await api('POST', '/caja/cerrar', {
    token: t,
    body: { efectivo_contado: 62000, observaciones: '  Cierre sin novedad  ' },
  });
  assert.equal(cierre.status, 200);
  const turno = cierre.body.data.turno;
  assert.equal(turno.id, turnoId);
  assert.equal(turno.estado, 'cerrada');
  assert.equal(turno.usuario_cierre_id, ids.cajero);
  assert.equal(turno.total_ventas_efectivo, 6990);
  assert.equal(turno.total_ingresos, 10000);
  assert.equal(turno.total_egresos, 5000);
  assert.equal(turno.efectivo_esperado, 61990);
  assert.equal(turno.efectivo_contado, 62000);
  assert.equal(turno.diferencia, 10);
  assert.equal(turno.observaciones, 'Cierre sin novedad');
  assert.ok(turno.cerrado_en);

  // Ya no hay turno abierto
  const actual = await api('GET', '/caja/actual', { token: t });
  assert.equal(actual.body.data.turno, null);
  const again = await api('POST', '/caja/cerrar', { token: t, body: { efectivo_contado: 0 } });
  assert.equal(again.status, 409);
  assert.equal(again.body.code, 'NO_OPEN_SHIFT');
  const mov = await api('POST', '/caja/movimientos', {
    token: t,
    body: { tipo: 'ingreso', monto: 1000, motivo: 'Tarde' },
  });
  assert.equal(mov.status, 409);
  assert.equal(mov.body.code, 'NO_OPEN_SHIFT');
});

test('historial de turnos cerrados: solo admin, ordenado y con límite validado', async () => {
  const hist = await api('GET', '/caja/historial', { token: tokens.admin });
  assert.equal(hist.status, 200);
  const turnos = hist.body.data.turnos;
  assert.equal(turnos.length, 1);
  assert.equal(turnos[0].id, turnoId);
  assert.equal(turnos[0].diferencia, 10);

  assert.equal((await api('GET', '/caja/historial?limit=1', { token: tokens.admin })).body.data.turnos.length, 1);
  for (const limit of ['0', '201', 'abc', '1.5', '-3']) {
    const res = await api('GET', `/caja/historial?limit=${limit}`, { token: tokens.admin });
    assert.equal(res.status, 400, limit);
    assert.equal(res.body.code, 'INVALID_FILTER');
  }
});

test('frontera de turnos en el mismo segundo: no re-cuenta pedidos previos a la apertura', async () => {
  const t = tokens.cajero;

  // Pedido en efectivo creado ANTES de abrir el turno
  const previo = await crearPedido({ metodo_pago: 'efectivo', pagado: true });
  assert.equal(previo.status, 201);
  const pedidoPrevioId = previo.body.data.pedido.id;

  const abrir = await api('POST', '/caja/abrir', { token: t, body: { monto_inicial: 10000 } });
  assert.equal(abrir.status, 201);
  const turno1 = abrir.body.data.turno;
  assert.ok(!('pedido_corte_id' in turno1), 'el corte interno de pedidos no debe exponerse en la API');

  // Forzar mismo segundo: el pedido previo queda con creado_en === abierto_en
  db.prepare('UPDATE pedidos SET creado_en = ? WHERE id = ?').run(turno1.abierto_en, pedidoPrevioId);
  const recienAbierto = await api('GET', '/caja/actual', { token: t });
  assert.equal(
    recienAbierto.body.data.turno.total_ventas_efectivo,
    0,
    'no debe contar un pedido anterior a la apertura aunque coincida en el segundo'
  );
  assert.equal(recienAbierto.body.data.turno.efectivo_esperado, 10000);

  // Pedido creado después de abrir sí suma
  const dentro = await crearPedido({ metodo_pago: 'efectivo', pagado: true });
  assert.equal(dentro.status, 201);
  const totalDentro = dentro.body.data.pedido.total;
  const enCurso = await api('GET', '/caja/actual', { token: t });
  assert.equal(enCurso.body.data.turno.total_ventas_efectivo, totalDentro);

  // Cerrar el primer turno
  const cierre1 = await api('POST', '/caja/cerrar', {
    token: t,
    body: { efectivo_contado: 10000 + totalDentro },
  });
  assert.equal(cierre1.status, 200);
  assert.equal(cierre1.body.data.turno.total_ventas_efectivo, totalDentro);
  assert.equal(cierre1.body.data.turno.diferencia, 0);

  // Reabrir inmediatamente y simular que ambos turnos comparten el mismo abierto_en
  const abrir2 = await api('POST', '/caja/abrir', { token: t, body: { monto_inicial: 5000 } });
  assert.equal(abrir2.status, 201);
  const turno2 = abrir2.body.data.turno;
  db.prepare('UPDATE turnos_caja SET abierto_en = ? WHERE id = ?').run(turno1.abierto_en, turno2.id);

  const nuevoTurno = await api('GET', '/caja/actual', { token: t });
  assert.equal(
    nuevoTurno.body.data.turno.total_ventas_efectivo,
    0,
    'el turno nuevo no debe recontar ventas del turno anterior'
  );
  assert.equal(nuevoTurno.body.data.turno.efectivo_esperado, 5000);

  // Un pedido nuevo después de la segunda apertura sí se cuenta
  const nuevo = await crearPedido({ metodo_pago: 'efectivo', pagado: true });
  assert.equal(nuevo.status, 201);
  const totalNuevo = nuevo.body.data.pedido.total;
  const conVenta = await api('GET', '/caja/actual', { token: t });
  assert.equal(conVenta.body.data.turno.total_ventas_efectivo, totalNuevo);

  // Cerrar el segundo turno para dejar la caja sin turno abierto
  const cierre2 = await api('POST', '/caja/cerrar', {
    token: t,
    body: { efectivo_contado: 5000 + totalNuevo },
  });
  assert.equal(cierre2.status, 200);
  assert.equal(cierre2.body.data.turno.diferencia, 0);
  assert.ok(!('pedido_corte_id' in cierre2.body.data.turno));
});
