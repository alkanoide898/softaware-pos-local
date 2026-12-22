const catalogoRoutes = require('./catalogoRoutes');
const catalogoService = require('./catalogoService');

/**
 * Interfaz pública del módulo Catálogo. Otros módulos (ej: pedidos) deben consumir
 * estas funciones y nunca consultar directamente las tablas `categorias` o `productos`.
 */
module.exports = {
  catalogoRoutes,
  catalogoService,
};
