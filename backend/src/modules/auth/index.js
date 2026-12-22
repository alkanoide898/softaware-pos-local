const authRoutes = require('./authRoutes');
const { authenticateJWT, authorizeRoles } = require('./authMiddleware');
const { ROLES } = require('./authService');

/**
 * Interfaz pública del módulo Auth para consumo desde otros módulos del monolito.
 * Ningún otro módulo debe consultar directamente la tabla `usuarios`.
 */
module.exports = {
  authRoutes,
  authenticateJWT,
  authorizeRoles,
  ROLES,
};
