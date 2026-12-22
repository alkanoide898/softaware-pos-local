/**
 * Pruebas de integración de los módulos Reportes y Backups.
 * Usan una base SQLite y una carpeta de respaldos temporales (nunca tocan data/ ni backups/).
 * Ejecutar con:  npm test
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('better-sqlite3');

// Entorno temporal: debe definirse ANTES de cargar la app/env
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sushi-pos-test-'));
const backupsDir = path.join(tmpDir, 'backups');
process.env.DB_PATH = path.join(tmpDir, 'test.db');
process.env.BACKUPS_DIR = backupsDir;

const app = require('../src/app');
const { db, initDatabase, closeDatabase } = require('../src/config/database');
const { seedDatabase } = require('../src/config/seed');

const FECHA = '2026-12-19';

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
  return res.body.data.pedido;
}

const listarArchivosBackups = () =>
  fs.existsSync(backupsDir) ? fs.readdirSync(backupsDir).filter((f) => f.endsWith('.db')) : [];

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

// ---------- Reportes: pedidos cancelados ----------

test('los pedidos cancelados no suman en ventas ni en productos más vendidos', async () => {
  // Pedidos válidos (precios del seed: producto 1=$6.990, 4=$4.290, 6=$4.490, 2=$6.490)
  const p1 = await crearPedido({
    cliente_nombre: 'Válido 1',
    metodo_pago: 'efectivo',
    pagado: true,
    items: [{ producto_id: 1, cantidad: 1 }], // 6.990
  });
  const p2 = await crearPedido({
    cliente_nombre: 'Válido 2',
    metodo_pago: 'debito',
    pagado: false,
    items: [{ producto_id: 4, cantidad: 2 }], // 8.580
  });
  const p3 = await crearPedido({
    cliente_nombre: 'Válido 3',
    tipo_entrega: 'delivery',
    direccion_entrega: 'Av. Siempre Viva 742',
    costo_envio: 2000,
    metodo_pago: 'transferencia',
    pagado: true,
    items: [{ producto_id: 6, cantidad: 1 }], // 4.490 + 2.000 = 6.490
  });

  // Pedido que luego se cancela: no debe aportar a ningún total ni al top de productos
  const cancelado = await crearPedido({
    cliente_nombre: 'Cancelado',
    metodo_pago: 'efectivo',
    pagado: true,
    items: [{ producto_id: 2, cantidad: 1 }], // 6.490
  });
  await cancelarPedido(cancelado.id);

  assert.equal(p1.total, 6990);
  assert.equal(p2.total, 8580);
  assert.equal(p3.total, 6490);

  // Fijar todos los pedidos en la fecha de prueba para que el reporte sea determinista
  db.prepare('UPDATE pedidos SET creado_en = ?').run(`${FECHA} 12:00:00`);

  const res = await api('GET', `/reportes/resumen-ventas?fecha=${FECHA}`, { token: tokens.admin });
  assert.equal(res.status, 200);
  const r = res.body.data;
  assert.equal(r.fecha, FECHA);
  assert.equal(r.pedidos_validos, 3);
  assert.equal(r.pedidos_cancelados, 1);
  assert.equal(r.total_vendido, 6990 + 8580 + 6490, 'no debe incluir los 6.490 del pedido cancelado');
  assert.equal(r.total_envios, 2000);
  assert.equal(r.total_cobrado, 6990 + 6490, 'solo pedidos válidos pagados');

  const efectivo = r.porMetodoPago.find((m) => m.metodo_pago === 'efectivo');
  assert.deepEqual({ ...efectivo }, { metodo_pago: 'efectivo', cantidad: 1, total: 6990 });
  assert.equal(r.porMetodoPago.reduce((acc, m) => acc + m.total, 0), r.total_vendido);

  const delivery = r.porTipoEntrega.find((t) => t.tipo_entrega === 'delivery');
  assert.equal(delivery.cantidad, 1);
  assert.equal(delivery.total, 6490);
  assert.equal(delivery.costo_envio, 2000);
  assert.equal(r.porTipoEntrega.reduce((acc, t) => acc + t.total, 0), r.total_vendido);

  const top = await api('GET', `/reportes/top-productos?desde=${FECHA}&hasta=${FECHA}&limite=10`, {
    token: tokens.admin,
  });
  assert.equal(top.status, 200);
  const productos = top.body.data.productos;
  assert.deepEqual(
    productos.map((p) => p.producto_id),
    [4, 1, 6],
    'el producto 2 solo estaba en un pedido cancelado y no debe aparecer'
  );
  assert.equal(productos.find((p) => p.producto_id === 4).ingresos, 8580);
  assert.ok(!productos.some((p) => p.producto_id === 2));
  assert.ok(productos.every((p) => typeof p.cantidad === 'number' && p.cantidad > 0));
});

// ---------- Permisos ----------

test('cajero y cocina reciben 403 en todas las rutas de reportes y backups', async () => {
  const rutas = [
    ['GET', `/reportes/resumen-ventas?fecha=${FECHA}`],
    ['GET', `/reportes/top-productos?desde=${FECHA}&hasta=${FECHA}`],
    ['GET', '/backups'],
    ['POST', '/backups'],
  ];

  const backupsAntes = listarArchivosBackups().length;

  for (const rol of ['cajero', 'cocina']) {
    for (const [method, url] of rutas) {
      const res = await api(method, url, { token: tokens[rol] });
      assert.equal(res.status, 403, `${rol} ${method} ${url}`);
      assert.equal(res.body.code, 'FORBIDDEN_ROLE', `${rol} ${method} ${url}`);
    }
  }

  assert.equal(listarArchivosBackups().length, backupsAntes, 'los 403 no deben crear respaldos');
});

test('sin token -> 401 en reportes y backups', async () => {
  assert.equal((await api('GET', `/reportes/resumen-ventas?fecha=${FECHA}`)).status, 401);
  assert.equal((await api('GET', `/reportes/top-productos?desde=${FECHA}&hasta=${FECHA}`)).status, 401);
  assert.equal((await api('GET', '/backups')).status, 401);
  assert.equal((await api('POST', '/backups')).status, 401);
});

// ---------- Validación de fechas ----------

test('fechas inválidas o rangos inválidos en reportes -> 400', async () => {
  const fechasInvalidas = [
    '2026-13-01',
    '2026-02-30',
    '2026-00-10',
    '2026-1-1',
    '19-12-2026',
    'abc',
    '2026-12-19;DROP TABLE pedidos',
    "2026-12-19' OR '1'='1",
  ];

  for (const fecha of fechasInvalidas) {
    const res = await api('GET', `/reportes/resumen-ventas?fecha=${encodeURIComponent(fecha)}`, {
      token: tokens.admin,
    });
    assert.equal(res.status, 400, `fecha ${fecha}`);
    assert.equal(res.body.ok, false);
  }

  const casosTop = [
    `desde=2026-02-30&hasta=${FECHA}`,
    `desde=19-12-2026&hasta=${FECHA}`,
    `desde=${FECHA}&hasta=2026-13-45`,
    `desde=2026-12-20&hasta=${FECHA}`,
    `desde=2024-01-01&hasta=${FECHA}`,
    `desde=${FECHA}&hasta=${FECHA}&limite=0`,
    `desde=${FECHA}&hasta=${FECHA}&limite=51`,
    `desde=${FECHA}&hasta=${FECHA}&limite=abc`,
    `desde=${FECHA}&hasta=${FECHA}&limite=1.5`,
    `desde=${FECHA}&hasta=${FECHA};DROP%20TABLE%20pedidos`,
  ];

  for (const query of casosTop) {
    const res = await api('GET', `/reportes/top-productos?${query}`, { token: tokens.admin });
    assert.equal(res.status, 400, query);
    assert.equal(res.body.ok, false);
  }

  // La base sigue intacta
  assert.ok(db.prepare('SELECT COUNT(*) AS c FROM pedidos').get().c >= 4);
});

// ---------- Backups ----------

test('POST /api/backups genera un archivo SQLite válido y legible', async () => {
  const antes = listarArchivosBackups().length;
  const respuesta = await api('POST', '/backups', { token: tokens.admin });

  assert.equal(respuesta.status, 201);
  assert.equal(respuesta.body.ok, true);
  const backup = respuesta.body.data.backup;
  assert.ok(backup && typeof backup.nombre === 'string');
  assert.match(backup.nombre, /^backup-[\w.-]+\.db$/);
  assert.ok(backup.tamano > 0);

  const archivo = path.join(backupsDir, backup.nombre);
  assert.ok(fs.existsSync(archivo), 'el archivo debe existir en BACKUPS_DIR');
  assert.equal(listarArchivosBackups().length, antes + 1, 'no debe dejar archivos temporales');
  assert.equal(fs.statSync(archivo).size, backup.tamano);

  // Cabecera mágica de SQLite
  const header = Buffer.alloc(16);
  const fd = fs.openSync(archivo, 'r');
  try {
    fs.readSync(fd, header, 0, 16, 0);
  } finally {
    fs.closeSync(fd);
  }
  assert.equal(header.toString('latin1'), 'SQLite format 3\0');

  // Abrir en solo lectura e inspeccionar integridad y contenido real
  const copia = new Database(archivo, { readonly: true });
  try {
    assert.equal(copia.pragma('integrity_check', { simple: true }), 'ok');
    const tablas = copia
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((t) => t.name);
    for (const tabla of ['usuarios', 'categorias', 'productos', 'pedidos', 'detalle_pedidos']) {
      assert.ok(tablas.includes(tabla), `debe contener la tabla ${tabla}`);
    }
    assert.equal(
      copia.prepare('SELECT COUNT(*) AS c FROM pedidos').get().c,
      db.prepare('SELECT COUNT(*) AS c FROM pedidos').get().c,
      'debe incluir los pedidos actuales'
    );
    const pedidoCancelado = copia
      .prepare("SELECT COUNT(*) AS c FROM pedidos WHERE estado = 'cancelado'")
      .get().c;
    assert.equal(pedidoCancelado, 1);
    assert.ok(
      copia.prepare("SELECT COUNT(*) AS c FROM usuarios WHERE username = 'admin'").get().c >= 1
    );
  } finally {
    copia.close();
  }

  // El listado (solo admin) incluye el respaldo recién creado
  const listado = await api('GET', '/backups', { token: tokens.admin });
  assert.equal(listado.status, 200);
  assert.ok(listado.body.data.backups.some((b) => b.nombre === backup.nombre));
});
