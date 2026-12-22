const { db } = require('../../config/database');

/**
 * Repositorio exclusivo del dominio Caja (tablas `turnos_caja` y `movimientos_caja`).
 * Las ventas en efectivo se obtienen desde el servicio público de `pedidos`.
 */

const TURNO_COLUMNS = `id, usuario_apertura_id, usuario_cierre_id, monto_inicial, total_ventas_efectivo,
  total_ingresos, total_egresos, efectivo_esperado, efectivo_contado, diferencia, estado,
  observaciones, abierto_en, cerrado_en, pedido_corte_id`;

/** Ejecuta `fn` en una transacción BEGIN IMMEDIATE (serializa escrituras concurrentes). */
function runInTransaction(fn) {
  return db.transaction(fn).immediate();
}

const nowLocalStmt = db.prepare(`SELECT datetime('now', 'localtime') AS ahora`);

const findAbiertoStmt = db.prepare(
  `SELECT ${TURNO_COLUMNS} FROM turnos_caja WHERE estado = 'abierta' ORDER BY id DESC LIMIT 1`
);

const insertTurnoStmt = db.prepare(`
  INSERT INTO turnos_caja (usuario_apertura_id, monto_inicial, estado, observaciones, abierto_en, pedido_corte_id)
  VALUES (?, ?, 'abierta', ?, ?, ?)
`);

const findTurnoByIdStmt = db.prepare(`SELECT ${TURNO_COLUMNS} FROM turnos_caja WHERE id = ? LIMIT 1`);

const insertMovimientoStmt = db.prepare(`
  INSERT INTO movimientos_caja (turno_id, usuario_id, tipo, monto, motivo, creado_en)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const findMovimientoStmt = db.prepare(
  `SELECT id, turno_id, usuario_id, tipo, monto, motivo, creado_en FROM movimientos_caja WHERE id = ?`
);

const sumMovimientosStmt = db.prepare(`
  SELECT
    COALESCE(SUM(CASE WHEN tipo = 'ingreso' THEN monto ELSE 0 END), 0) AS ingresos,
    COALESCE(SUM(CASE WHEN tipo = 'egreso' THEN monto ELSE 0 END), 0) AS egresos
  FROM movimientos_caja
  WHERE turno_id = ?
`);

const listMovimientosStmt = db.prepare(`
  SELECT id, turno_id, usuario_id, tipo, monto, motivo, creado_en
  FROM movimientos_caja
  WHERE turno_id = ?
  ORDER BY id ASC
`);

// Compare-and-swap: solo cierra si el turno sigue abierto
const cerrarTurnoStmt = db.prepare(`
  UPDATE turnos_caja
  SET usuario_cierre_id = ?, total_ventas_efectivo = ?, total_ingresos = ?, total_egresos = ?,
      efectivo_esperado = ?, efectivo_contado = ?, diferencia = ?, estado = 'cerrada',
      observaciones = ?, cerrado_en = ?
  WHERE id = ? AND estado = 'abierta'
`);

const listCerradosStmt = db.prepare(`
  SELECT ${TURNO_COLUMNS} FROM turnos_caja
  WHERE estado = 'cerrada'
  ORDER BY cerrado_en DESC, id DESC
  LIMIT ?
`);

function getAhoraLocal() {
  return nowLocalStmt.get().ahora;
}

function findTurnoAbierto() {
  return findAbiertoStmt.get() || null;
}

function findTurnoById(id) {
  return findTurnoByIdStmt.get(id) || null;
}

function insertTurno({ usuarioId, montoInicial, observaciones, abiertoEn, pedidoCorteId }) {
  const result = insertTurnoStmt.run(usuarioId, montoInicial, observaciones, abiertoEn, pedidoCorteId);
  return Number(result.lastInsertRowid);
}

function insertMovimiento({ turnoId, usuarioId, tipo, monto, motivo, creadoEn }) {
  const result = insertMovimientoStmt.run(turnoId, usuarioId, tipo, monto, motivo, creadoEn);
  return findMovimientoStmt.get(Number(result.lastInsertRowid));
}

function sumMovimientos(turnoId) {
  return sumMovimientosStmt.get(turnoId);
}

function listMovimientos(turnoId) {
  return listMovimientosStmt.all(turnoId);
}

function cerrarTurno(id, d) {
  return cerrarTurnoStmt.run(
    d.usuarioCierreId,
    d.totalVentasEfectivo,
    d.totalIngresos,
    d.totalEgresos,
    d.efectivoEsperado,
    d.efectivoContado,
    d.diferencia,
    d.observaciones,
    d.cerradoEn,
    id
  ).changes;
}

function listTurnosCerrados(limit) {
  return listCerradosStmt.all(limit);
}

module.exports = {
  runInTransaction,
  getAhoraLocal,
  findTurnoAbierto,
  findTurnoById,
  insertTurno,
  insertMovimiento,
  sumMovimientos,
  listMovimientos,
  cerrarTurno,
  listTurnosCerrados,
};
