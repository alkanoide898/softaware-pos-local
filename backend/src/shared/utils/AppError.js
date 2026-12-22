class AppError extends Error {
  /**
   * @param {string} message Mensaje claro en español para mostrar al usuario
   * @param {number} statusCode Código HTTP (400, 401, 403, 404, 409, 429, 500)
   * @param {string} [code] Código interno opcional
   */
  constructor(message, statusCode = 400, code = 'APP_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
