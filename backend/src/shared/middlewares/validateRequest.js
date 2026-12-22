const AppError = require('../utils/AppError');

/**
 * Limpia espacios extremos y asegura tipo string.
 */
function cleanString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Middleware reutilizable para exigir campos obligatorios en req.body.
 * @param {string[]} fields Lista de nombres de campos requeridos
 */
function requireBodyFields(fields) {
  return (req, _res, next) => {
    if (!req.body || typeof req.body !== 'object') {
      return next(new AppError('El cuerpo de la solicitud es inválido.', 400, 'INVALID_BODY'));
    }

    const missing = fields.filter((field) => {
      const val = req.body[field];
      return val === undefined || val === null || (typeof val === 'string' && val.trim() === '');
    });

    if (missing.length > 0) {
      return next(
        new AppError(
          `Faltan campos obligatorios: ${missing.join(', ')}.`,
          400,
          'MISSING_REQUIRED_FIELDS'
        )
      );
    }

    return next();
  };
}

module.exports = {
  cleanString,
  requireBodyFields,
};
