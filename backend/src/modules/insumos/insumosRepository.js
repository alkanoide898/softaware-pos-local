const { db } = require('../../config/database');

/**
 * Repositorio exclusivo del dominio Insumos (tablas `insumos` y `movimientos_insumo`).
 * Todas las consultas son parametrizadas.
 */

const INSUMO_COLUMNS = 'id, nombre, unidad, stock_actual, stock_minimo, activo, actualizado_en';

const listInsumosStmt = db.prepare(`
  SELECT ${INSUMO_COLUMNS}
  FROM insumos
  ORDER BY nombre COLLATE NOCASE ASC, id ASC
`);

const findInsumoByIdStmt = db.prepare(`
  SELECT ${INSUMO_COLUMNS}
  FROM insumos
  WHERE id = ?
  LIMIT 1
`);

const findInsumoByNombreStmt = db.prepare(`
  SELECT ${INSUMO_COLUMNS}
  FROM insumos
  WHERE nombre = ? COLLATE NOCASE
  LIMIT 1
`);

const insertInsumoStmt = db.prepare(`
  INSERT INTO insumos (nombre, unidad, stock_actual, stock_minimo, activo)
  VALUES (?, ?, ?, ?, 1)
`);

const updateInsumoStmt = db.prepare(`
  UPDATE insumos
  SET nombre = ?, unidad = ?, stock_minimo = ?, activo = ?,
      actualizado_en = datetime('now', 'localtime')
  WHERE id = ?
`);

const updateStockStmt = db.prepare(`
  UPDATE insumos
  SET stock_actual = ?, actualizado_en = datetime('now', 'localtime')
  WHERE id = ?
`);

const insertMovimientoStmt = db.prepare(`
  INSERT INTO movimientos_insumo (insumo_id, tipo, cantidad, motivo, usuario_id)
  VALUES (?, ?, ?, ?, ?)
`);

const MOVIMIENTO_SELECT = `
  SELECT m.id, m.insumo_id, m.tipo, m.cantidad, m.motivo, m.usuario_id,
         u.nombre AS usuario_nombre, m.creado_en
  FROM movimientos_insumo m
  LEFT JOIN usuarios u ON u.id = m.usuario_id
`;

const findMovimientoByIdStmt = db.prepare(`${MOVIMIENTO_SELECT} WHERE m.id = ? LIMIT 1`);

const listMovimientosByInsumoStmt = db.prepare(`
  ${MOVIMIENTO_SELECT}
  WHERE m.insumo_id = ?
  ORDER BY m.creado_en DESC, m.id DESC
  LIMIT ?
`);

function listInsumos() {
  return listInsumosStmt.all();
}

function findInsumoById(id) {
  return findInsumoByIdStmt.get(id) || null;
}

function findInsumoByNombre(nombre) {
  return findInsumoByNombreStmt.get(nombre) || null;
}

function createInsumo({ nombre, unidad, stockActual, stockMinimo }) {
  const result = insertInsumoStmt.run(nombre, unidad, stockActual, stockMinimo);
  return findInsumoById(result.lastInsertRowid);
}

function updateInsumo(id, { nombre, unidad, stockMinimo, activo }) {
  const info = updateInsumoStmt.run(nombre, unidad, stockMinimo, activo ? 1 : 0, id);
  return info.changes === 0 ? null : findInsumoById(id);
}

function updateStock(id, stockActual) {
  const info = updateStockStmt.run(stockActual, id);
  return info.changes === 0 ? null : findInsumoById(id);
}

function insertMovimiento({ insumoId, tipo, cantidad, motivo, usuarioId }) {
  const result = insertMovimientoStmt.run(insumoId, tipo, cantidad, motivo, usuarioId);
  return Number(result.lastInsertRowid);
}

function findMovimientoById(id) {
  return findMovimientoByIdStmt.get(id) || null;
}

function listMovimientosByInsumo(insumoId, limit) {
  return listMovimientosByInsumoStmt.all(insumoId, limit);
}

/** Ejecuta una función dentro de una transacción SQL con bloqueo de escritura inmediato. */
function runInTransactionImmediate(fn) {
  return db.transaction(fn).immediate();
}

module.exports = {
  listInsumos,
  findInsumoById,
  findInsumoByNombre,
  createInsumo,
  updateInsumo,
  updateStock,
  insertMovimiento,
  findMovimientoById,
  listMovimientosByInsumo,
  runInTransactionImmediate,
};
