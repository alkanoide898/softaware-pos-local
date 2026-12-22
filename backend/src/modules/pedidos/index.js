const pedidosRoutes = require('./pedidosRoutes');
const pedidosService = require('./pedidosService');

/**
 * Interfaz pública del módulo Pedidos. Otros módulos (ej: reportes) deben consumir
 * estas funciones y nunca consultar directamente las tablas `pedidos` o `detalle_pedidos`.
 */
module.exports = {
  pedidosRoutes,
  pedidosService,
};
