/**
 * Envuelve controladores asíncronos para capturar cualquier promesa rechazada
 * y delegarla al middleware global de errores sin caer el servidor Express.
 */
function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
