const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../../config/env');
const AppError = require('../../shared/utils/AppError');
const authRepository = require('./authRepository');

/**
 * Verifica el JWT enviado en Authorization: Bearer <token> y comprueba en SQLite
 * que el usuario siga existiendo y activo, actualizando su rol en tiempo real.
 */
function authenticateJWT(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(
      new AppError('Acceso no autorizado. Debes iniciar sesión.', 401, 'MISSING_TOKEN')
    );
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(
      new AppError('Token de sesión vacío. Inicia sesión nuevamente.', 401, 'EMPTY_TOKEN')
    );
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    const user = authRepository.findSessionById(payload.sub);

    if (!user) {
      return next(
        new AppError('La cuenta asociada a esta sesión ya no existe.', 401, 'USER_NOT_FOUND')
      );
    }

    if (!user.activo) {
      return next(
        new AppError('Tu cuenta fue desactivada por el administrador.', 403, 'USER_DISABLED')
      );
    }

    // La versión de sesión invalida tokens de logins antiguos (logout, contraseña, estado)
    if (payload.ver !== user.token_version) {
      return next(
        new AppError(
          'Tu sesión fue cerrada o invalidada. Inicia sesión nuevamente.',
          401,
          'SESSION_REVOKED'
        )
      );
    }

    // Adjuntar únicamente identidad pública segura en req.user
    req.user = {
      id: user.id,
      nombre: user.nombre,
      username: user.username,
      rol: user.rol,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Middleware de control estricto de roles.
 * Ejemplo: authorizeRoles('admin', 'cajero')
 */
function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError('Sesión no verificada. Inicia sesión nuevamente.', 401, 'UNAUTHENTICATED')
      );
    }

    if (!allowedRoles.includes(req.user.rol)) {
      return next(
        new AppError(
          `Acceso denegado. Tu rol (${req.user.rol}) no tiene permisos para esta operación.`,
          403,
          'FORBIDDEN_ROLE'
        )
      );
    }

    return next();
  };
}

module.exports = {
  authenticateJWT,
  authorizeRoles,
};
