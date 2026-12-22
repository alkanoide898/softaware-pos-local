const { db } = require('../../config/database');

/**
 * Repositorio de SOLO LECTURA del módulo Reportes.
 *
 * Excepción deliberada al aislamiento entre módulos: los reportes cruzan datos de varios
 * dominios (pedidos, catálogo, insumos, caja) y hacerlo vía servicios públicos obligaría a
 * modificar esos módulos. Aquí nunca se escribe: solo SELECT parametrizados.
 *
 * Todos los rangos son [desde, hastaExcl) sobre texto 'YYYY-MM-DD HH:MM:SS' (hora local),
 * lo que permite usar los índices de `creado_en` (a diferencia de date(creado_en)).
 * Los pedidos cancelados nunca suman en ventas.
 */

// ---------- Dashboard ----------

const totalesStmt = db.prepare(`
  SELECT
    COALESCE(SUM(CASE WHEN estado != 'cancelado' THEN total ELSE 0 END), 0) AS total_vendido,
    COALESCE(SUM(CASE WHEN estado != 'cancelado' THEN 1 ELSE 0 END), 0) AS pedidos_validos,
    COALESCE(SUM(CASE WHEN estado = 'cancelado' THEN 1 ELSE 0 END), 0) AS pedidos_cancelados,
    COALESCE(SUM(CASE WHEN estado = 'cancelado' THEN total ELSE 0 END), 0) AS monto_cancelado
  FROM pedidos
  WHERE creado_en >= ? AND creado_en < ?
`);

// Los extras son por unidad: se multiplican por la cantidad de la línea
const totalExtrasStmt = db.prepare(`
  SELECT COALESCE(SUM(e.precio_unitario * d.cantidad), 0) AS total_extras
  FROM detalle_pedido_extras e
  JOIN detalle_pedidos d ON d.id = e.detalle_pedido_id
  JOIN pedidos p ON p.id = d.pedido_id
  WHERE p.estado != 'cancelado' AND p.creado_en >= ? AND p.creado_en < ?
`);

const porMetodoPagoStmt = db.prepare(`
  SELECT metodo_pago, COUNT(*) AS pedidos, COALESCE(SUM(total), 0) AS total
  FROM pedidos
  WHERE estado != 'cancelado' AND creado_en >= ? AND creado_en < ?
  GROUP BY metodo_pago
  ORDER BY total DESC, metodo_pago ASC
`);

const porTipoEntregaStmt = db.prepare(`
  SELECT tipo_entrega, COUNT(*) AS pedidos, COALESCE(SUM(total), 0) AS total
  FROM pedidos
  WHERE estado != 'cancelado' AND creado_en >= ? AND creado_en < ?
  GROUP BY tipo_entrega
  ORDER BY total DESC, tipo_entrega ASC
`);

const porHoraStmt = db.prepare(`
  SELECT CAST(strftime('%H', creado_en) AS INTEGER) AS hora,
         COUNT(*) AS pedidos,
         COALESCE(SUM(total), 0) AS total
  FROM pedidos
  WHERE estado != 'cancelado' AND creado_en >= ? AND creado_en < ?
  GROUP BY hora
  ORDER BY hora ASC
`);

// ---------- Productos y extras ----------

// Ingresos de producto = cantidad * precio_unitario (sin extras, que se reportan aparte)
const topProductosStmt = db.prepare(`
  SELECT pr.id AS id,
         pr.nombre AS nombre,
         c.nombre AS categoria,
         SUM(d.cantidad) AS cantidad,
         SUM(d.cantidad * d.precio_unitario) AS ingresos
  FROM detalle_pedidos d
  JOIN pedidos p ON p.id = d.pedido_id
  JOIN productos pr ON pr.id = d.producto_id
  JOIN categorias c ON c.id = pr.categoria_id
  WHERE p.estado != 'cancelado' AND p.creado_en >= ? AND p.creado_en < ?
  GROUP BY pr.id
  ORDER BY cantidad DESC, ingresos DESC, pr.id ASC
  LIMIT ?
`);

const porCategoriaStmt = db.prepare(`
  SELECT c.nombre AS categoria,
         SUM(d.cantidad) AS cantidad,
         SUM(d.cantidad * d.precio_unitario) AS ingresos
  FROM detalle_pedidos d
  JOIN pedidos p ON p.id = d.pedido_id
  JOIN productos pr ON pr.id = d.producto_id
  JOIN categorias c ON c.id = pr.categoria_id
  WHERE p.estado != 'cancelado' AND p.creado_en >= ? AND p.creado_en < ?
  GROUP BY c.id
  ORDER BY ingresos DESC, cantidad DESC, c.id ASC
`);

const topExtrasStmt = db.prepare(`
  SELECT e.nombre_extra AS nombre_extra,
         SUM(d.cantidad) AS cantidad,
         SUM(e.precio_unitario * d.cantidad) AS ingresos
  FROM detalle_pedido_extras e
  JOIN detalle_pedidos d ON d.id = e.detalle_pedido_id
  JOIN pedidos p ON p.id = d.pedido_id
  WHERE p.estado != 'cancelado' AND p.creado_en >= ? AND p.creado_en < ?
  GROUP BY e.nombre_extra
  ORDER BY cantidad DESC, ingresos DESC, e.nombre_extra ASC
  LIMIT ?
`);

// ---------- Operación ----------

const resumenCajaStmt = db.prepare(`
  SELECT
    COUNT(*) AS turnos_cerrados,
    COALESCE(SUM(diferencia), 0) AS total_diferencia,
    COALESCE(SUM(CASE WHEN diferencia < 0 THEN 1 ELSE 0 END), 0) AS turnos_con_faltante,
    COALESCE(SUM(CASE WHEN diferencia > 0 THEN 1 ELSE 0 END), 0) AS turnos_con_sobrante
  FROM turnos_caja
  WHERE estado = 'cerrada' AND cerrado_en >= ? AND cerrado_en < ?
`);

const listTurnosStmt = db.prepare(`
  SELECT t.id, t.abierto_en, t.cerrado_en,
         ua.nombre AS usuario_apertura, uc.nombre AS usuario_cierre,
         t.monto_inicial, t.total_ventas_efectivo, t.total_ingresos, t.total_egresos,
         t.efectivo_esperado, t.efectivo_contado, t.diferencia, t.observaciones
  FROM turnos_caja t
  LEFT JOIN usuarios ua ON ua.id = t.usuario_apertura_id
  LEFT JOIN usuarios uc ON uc.id = t.usuario_cierre_id
  WHERE t.estado = 'cerrada' AND t.cerrado_en >= ? AND t.cerrado_en < ?
  ORDER BY t.cerrado_en DESC, t.id DESC
`);

const movimientosPorTipoStmt = db.prepare(`
  SELECT tipo, COUNT(*) AS movimientos
  FROM movimientos_insumo
  WHERE creado_en >= ? AND creado_en < ?
  GROUP BY tipo
`);

const topSalidasInsumosStmt = db.prepare(`
  SELECT i.id AS insumo_id, i.nombre, i.unidad,
         COUNT(*) AS movimientos,
         SUM(m.cantidad) AS cantidad
  FROM movimientos_insumo m
  JOIN insumos i ON i.id = m.insumo_id
  WHERE m.tipo = 'salida' AND m.creado_en >= ? AND m.creado_en < ?
  GROUP BY i.id
  ORDER BY cantidad DESC, i.id ASC
  LIMIT ?
`);

// ---------- Exportación ----------

const pedidosCsvStmt = db.prepare(`
  SELECT id,
         date(creado_en) AS fecha,
         strftime('%H:%M:%S', creado_en) AS hora,
         estado, tipo_entrega, metodo_pago, total, monto_pagado, vuelto
  FROM pedidos
  WHERE creado_en >= ? AND creado_en < ?
  ORDER BY creado_en ASC, id ASC
`);

module.exports = {
  getTotales: (desde, hastaExcl) => totalesStmt.get(desde, hastaExcl),
  getTotalExtras: (desde, hastaExcl) => totalExtrasStmt.get(desde, hastaExcl).total_extras,
  getPorMetodoPago: (desde, hastaExcl) => porMetodoPagoStmt.all(desde, hastaExcl),
  getPorTipoEntrega: (desde, hastaExcl) => porTipoEntregaStmt.all(desde, hastaExcl),
  getPorHora: (desde, hastaExcl) => porHoraStmt.all(desde, hastaExcl),
  getTopProductos: (desde, hastaExcl, limite) => topProductosStmt.all(desde, hastaExcl, limite),
  getPorCategoria: (desde, hastaExcl) => porCategoriaStmt.all(desde, hastaExcl),
  getTopExtras: (desde, hastaExcl, limite) => topExtrasStmt.all(desde, hastaExcl, limite),
  getResumenCaja: (desde, hastaExcl) => resumenCajaStmt.get(desde, hastaExcl),
  listTurnosCerrados: (desde, hastaExcl) => listTurnosStmt.all(desde, hastaExcl),
  getMovimientosInsumoPorTipo: (desde, hastaExcl) => movimientosPorTipoStmt.all(desde, hastaExcl),
  getTopSalidasInsumos: (desde, hastaExcl, limite) => topSalidasInsumosStmt.all(desde, hastaExcl, limite),
  listPedidosParaCsv: (desde, hastaExcl) => pedidosCsvStmt.all(desde, hastaExcl),
};
