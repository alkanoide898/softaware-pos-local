const insumosRoutes = require('./insumosRoutes');
const insumosService = require('./insumosService');

/**
 * Interfaz pública del módulo Insumos. Otros módulos deben consumir estas funciones
 * y nunca consultar directamente las tablas `insumos` o `movimientos_insumo`.
 */
module.exports = {
  insumosRoutes,
  insumosService,
};
