const { db } = require('../../config/database');

/**
 * Repositorio exclusivo del dominio Pedidos (tablas `pedidos` y `detalle_pedidos`).
 * Todas las consultas son parametrizadas. No lee ni escribe tablas de otros módulos:
 * los datos de productos se obtienen desde el servicio público de `catalogo`.
 */

const PEDIDO_COLUMNS = `id, numero_orden, cliente_nombre, cliente_telefono, tipo_entrega,
  direccion_entrega, costo_envio, total, metodo_pago, pagado, estado, notas, creado_en, monto_pagado, vuelto`;

/**
 * Ejecuta `fn` dentro de una transacción de escritura (BEGIN IMMEDIATE / COMMIT).
 * Si `fn` lanza cualquier error se hace ROLLBACK completo y el error se propaga.
 * IMMEDIATE toma el bloqueo de escritura al inicio, de modo que dos pedidos simultáneos
 * se serializan y nunca reciben el mismo número de orden.
 */
function runInTransaction(fn) {
  return db.transaction(fn).immediate();
}

const nowLocalStmt = db.prepare(`SELECT datetime('now', 'localtime') AS ahora`);

const nextNumeroStmt = db.prepare(`
  SELECT COALESCE(MAX(numero_orden), 0) + 1 AS siguiente
  FROM pedidos
  WHERE date(creado_en) = ?
`);

const insertPedidoStmt = db.prepare(`
  INSERT INTO pedidos (
    numero_orden, cliente_nombre, cliente_telefono, tipo_entrega, direccion_entrega,
    costo_envio, total, metodo_pago, pagado, estado, notas, creado_en
  ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, 'pendiente', ?, ?)
`);

const insertDetalleStmt = db.prepare(`
  INSERT INTO detalle_pedidos (pedido_id, producto_id, cantidad, precio_unitario, subtotal)
  VALUES (?, ?, ?, ?, ?)
`);

const insertDetalleExtraStmt = db.prepare(`
  INSERT INTO detalle_pedido_extras (detalle_pedido_id, extra_id, nombre_extra, precio_unitario)
  VALUES (?, ?, ?, ?)
`);

const updateMontoPagadoStmt = db.prepare(`UPDATE pedidos SET monto_pagado = ?, vuelto = ? WHERE id = ?`);

const ventasEfectivoDesdeStmt = db.prepare(`
  SELECT COALESCE(SUM(total), 0) AS total
  FROM pedidos
  WHERE metodo_pago = 'efectivo' AND pagado = 1 AND estado != 'cancelado'
    AND creado_en >= ? AND id > ?
`);

const maxPedidoIdStmt = db.prepare(`SELECT COALESCE(MAX(id), 0) AS max_id FROM pedidos`);

const updateTotalStmt = db.prepare(`UPDATE pedidos SET total = ? WHERE id = ?`);

const findPedidoByIdStmt = db.prepare(`SELECT ${PEDIDO_COLUMNS} FROM pedidos WHERE id = ? LIMIT 1`);

// Cambio de estado "compare-and-swap": solo aplica si el pedido sigue en el estado esperado
const updateEstadoStmt = db.prepare(`UPDATE pedidos SET estado = ? WHERE id = ? AND estado = ?`);

const updatePagoStmt = db.prepare(`
  UPDATE pedidos
  SET pagado = COALESCE(?, pagado),
      metodo_pago = COALESCE(?, metodo_pago)
  WHERE id = ?
`);

const listCocinaStmt = db.prepare(`
  SELECT ${PEDIDO_COLUMNS}
  FROM pedidos
  WHERE estado IN ('pendiente', 'en_preparacion', 'listo')
  ORDER BY creado_en ASC, id ASC
`);

// ---------- Consultas de solo lectura para reportes (siempre excluyen pedidos cancelados) ----------

const resumenVentasStmt = db.prepare(`
  SELECT
    COALESCE(SUM(CASE WHEN estado != 'cancelado' THEN 1 ELSE 0 END), 0) AS pedidos_validos,
    COALESCE(SUM(CASE WHEN estado = 'cancelado' THEN 1 ELSE 0 END), 0) AS pedidos_cancelados,
    COALESCE(SUM(CASE WHEN estado != 'cancelado' THEN total ELSE 0 END), 0) AS total_vendido,
    COALESCE(SUM(CASE WHEN estado != 'cancelado' THEN costo_envio ELSE 0 END), 0) AS total_envios,
    COALESCE(SUM(CASE WHEN estado != 'cancelado' AND pagado = 1 THEN total ELSE 0 END), 0) AS total_cobrado
  FROM pedidos
  WHERE date(creado_en) = ?
`);

const ventasPorMetodoStmt = db.prepare(`
  SELECT metodo_pago, COUNT(*) AS cantidad, COALESCE(SUM(total), 0) AS total
  FROM pedidos
  WHERE date(creado_en) = ? AND estado != 'cancelado'
  GROUP BY metodo_pago
`);

const ventasPorTipoStmt = db.prepare(`
  SELECT tipo_entrega, COUNT(*) AS cantidad, COALESCE(SUM(total), 0) AS total,
         COALESCE(SUM(costo_envio), 0) AS costo_envio
  FROM pedidos
  WHERE date(creado_en) = ? AND estado != 'cancelado'
  GROUP BY tipo_entrega
`);

// Ingresos con el precio_unitario histórico guardado en cada línea (nunca el precio actual del catálogo)
const topProductosStmt = db.prepare(`
  SELECT d.producto_id,
         SUM(d.cantidad) AS cantidad,
         SUM(d.cantidad * d.precio_unitario) AS ingresos
  FROM detalle_pedidos d
  JOIN pedidos p ON p.id = d.pedido_id
  WHERE p.estado != 'cancelado' AND date(p.creado_en) BETWEEN ? AND ?
  GROUP BY d.producto_id
  ORDER BY cantidad DESC, ingresos DESC, d.producto_id ASC
  LIMIT ?
`);

function getResumenVentas(fecha) {
  return {
    ...resumenVentasStmt.get(fecha),
    porMetodoPago: ventasPorMetodoStmt.all(fecha),
    porTipoEntrega: ventasPorTipoStmt.all(fecha),
  };
}

function getTopProductos(desde, hasta, limite) {
  return topProductosStmt.all(desde, hasta, limite);
}

function getAhoraLocal() {
  return nowLocalStmt.get().ahora; // 'YYYY-MM-DD HH:MM:SS'
}

function getSiguienteNumeroOrden(fecha) {
  return nextNumeroStmt.get(fecha).siguiente;
}

function insertPedido(p) {
  const result = insertPedidoStmt.run(
    p.numeroOrden,
    p.clienteNombre,
    p.clienteTelefono,
    p.tipoEntrega,
    p.direccionEntrega,
    p.costoEnvio,
    p.metodoPago,
    p.pagado ? 1 : 0,
    p.notas,
    p.creadoEn
  );
  return Number(result.lastInsertRowid);
}

function insertDetalle({ pedidoId, productoId, cantidad, precioUnitario, subtotal }) {
  const result = insertDetalleStmt.run(pedidoId, productoId, cantidad, precioUnitario, subtotal);
  return Number(result.lastInsertRowid);
}

function insertDetalleExtra({ detalleId, extraId, nombreExtra, precioUnitario }) {
  insertDetalleExtraStmt.run(detalleId, extraId, nombreExtra, precioUnitario);
}

function updateTotal(pedidoId, total) {
  updateTotalStmt.run(total, pedidoId);
}

function findPedidoById(id) {
  return findPedidoByIdStmt.get(id) || null;
}

/** Devuelve true si el cambio se aplicó (el pedido seguía en `estadoActual`). */
function updateEstado(id, estadoActual, nuevoEstado) {
  return updateEstadoStmt.run(nuevoEstado, id, estadoActual).changes === 1;
}

function updatePago(id, { pagado, metodoPago }) {
  const pagadoValue = pagado === null || pagado === undefined ? null : pagado ? 1 : 0;
  updatePagoStmt.run(pagadoValue, metodoPago ?? null, id);
}

/** Filtros opcionales; solo se concatenan fragmentos fijos, los valores van como parámetros. */
function listPedidos({ estado = null, tipoEntrega = null, fecha = null, limit = 200 } = {}) {
  const conditions = [];
  const params = [];

  if (estado) {
    conditions.push('estado = ?');
    params.push(estado);
  }
  if (tipoEntrega) {
    conditions.push('tipo_entrega = ?');
    params.push(tipoEntrega);
  }
  if (fecha) {
    conditions.push('date(creado_en) = ?');
    params.push(fecha);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `SELECT ${PEDIDO_COLUMNS} FROM pedidos ${where} ORDER BY creado_en DESC, id DESC LIMIT ?`;
  return db.prepare(sql).all(...params, limit);
}

function listPedidosCocina() {
  return listCocinaStmt.all();
}

/** `pedidoIds` proviene de filas de la propia base: solo se generan marcadores `?`. */
function findDetallesByPedidoIds(pedidoIds) {
  if (pedidoIds.length === 0) return [];
  const placeholders = pedidoIds.map(() => '?').join(', ');
  return db
    .prepare(
      `SELECT id, pedido_id, producto_id, cantidad, precio_unitario, subtotal
       FROM detalle_pedidos
       WHERE pedido_id IN (${placeholders})
       ORDER BY pedido_id ASC, id ASC`
    )
    .all(...pedidoIds);
}

/** Extras de varias líneas de detalle en una sola consulta (sin N+1). */
function findExtrasByDetalleIds(detalleIds) {
  if (detalleIds.length === 0) return [];
  const placeholders = detalleIds.map(() => '?').join(', ');
  return db
    .prepare(
      `SELECT id, detalle_pedido_id, extra_id, nombre_extra, precio_unitario
       FROM detalle_pedido_extras
       WHERE detalle_pedido_id IN (${placeholders})
       ORDER BY detalle_pedido_id ASC, id ASC`
    )
    .all(...detalleIds);
}

/** Guarda monto recibido y vuelto (ambos null para limpiarlos). */
function updateMontoPagado(id, montoPagado, vuelto) {
  updateMontoPagadoStmt.run(montoPagado, vuelto, id);
}

/**
 * Suma de ventas en efectivo cobradas (no canceladas) creadas desde `desde` (fecha local)
 * y con id posterior al corte tomado al abrir el turno de caja.
 */
function getVentasEfectivoDesde(desde, despuesDePedidoId = 0) {
  return ventasEfectivoDesdeStmt.get(desde, despuesDePedidoId).total;
}

/** Último id de pedido registrado (corte para delimitar las ventas de un turno). */
function getMaxPedidoId() {
  return maxPedidoIdStmt.get().max_id;
}

module.exports = {
  updateMontoPagado,
  getVentasEfectivoDesde,
  getMaxPedidoId,
  runInTransaction,
  getAhoraLocal,
  getSiguienteNumeroOrden,
  insertPedido,
  insertDetalle,
  insertDetalleExtra,
  updateTotal,
  findPedidoById,
  updateEstado,
  updatePago,
  listPedidos,
  listPedidosCocina,
  findDetallesByPedidoIds,
  findExtrasByDetalleIds,
  getResumenVentas,
  getTopProductos,
};
