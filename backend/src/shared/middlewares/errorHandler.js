const AppError = require('../utils/AppError');

/**
 * Captura rutas no existentes bajo el servidor Express.
 */
function notFoundHandler(req, _res, next) {
  next(
    new AppError(
      `La ruta solicitada (${req.method} ${req.originalUrl}) no existe.`,
      404,
      'ROUTE_NOT_FOUND'
    )
  );
}

/**
 * Middleware global de manejo de errores.
 * Garantiza respuestas JSON consistentes en español y evita que errores no controlados
 * detengan el proceso o filtren detalles sensibles (hashes, SQL interno, trazas).
 */
function globalErrorHandler(err, _req, res, _next) {
  // 1. JSON malformado en el body
  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({
      ok: false,
      code: 'INVALID_JSON',
      message: 'El formato de los datos enviados es inválido.',
    });
  }

  // 2. Errores operacionales controlados de dominio
  if (err instanceof AppError || err.isOperational) {
    return res.status(err.statusCode || 400).json({
      ok: false,
      code: err.code || 'APP_ERROR',
      message: err.message,
    });
  }

  // 3. Errores de JWT
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      ok: false,
      code: 'TOKEN_EXPIRED',
      message: 'Tu sesión ha expirado. Por favor inicia sesión nuevamente.',
    });
  }
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      ok: false,
      code: 'INVALID_TOKEN',
      message: 'Credenciales de sesión inválidas. Inicia sesión nuevamente.',
    });
  }

  // 4. Errores conocidos de restricciones SQLite
  if (typeof err.code === 'string' && err.code.startsWith('SQLITE_CONSTRAINT')) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({
        ok: false,
        code: 'DUPLICATE_RECORD',
        message: 'Ya existe un registro con esos mismos datos únicos.',
      });
    }
    if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
      return res.status(409).json({
        ok: false,
        code: 'FOREIGN_KEY_CONFLICT',
        message: 'No se puede completar la operación porque el registro está vinculado a otros datos.',
      });
    }
    return res.status(400).json({
      ok: false,
      code: 'DB_CONSTRAINT',
      message: 'Los datos ingresados no cumplen las reglas de validación.',
    });
  }

  // 5. Error inesperado no controlado: registrar en consola local y responder mensaje seguro
  console.error('[ERROR NO CONTROLADO]', {
    timestamp: new Date().toISOString(),
    name: err.name,
    code: err.code,
    message: err.message,
    stack: err.stack,
  });

  return res.status(500).json({
    ok: false,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Ocurrió un error interno en el servidor local. Intenta nuevamente.',
  });
}

module.exports = {
  notFoundHandler,
  globalErrorHandler,
};
