/**
 * Normaliza un texto para comparaciones de unicidad de nombres:
 * forma canónica NFC, sin espacios extremos y en minúsculas (locale es).
 * Ej: " Salmón " y "SALMÓN" producen el mismo valor.
 */
function normalizarNombre(value) {
  return String(value).normalize('NFC').trim().toLocaleLowerCase('es');
}

module.exports = { normalizarNombre };
