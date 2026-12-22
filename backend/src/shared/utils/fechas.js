/** Utilidades de fechas AAAA-MM-DD (hora local del equipo, igual que `creado_en` en SQLite). */

const pad = (n) => String(n).padStart(2, '0');

/** true solo para fechas reales con formato AAAA-MM-DD (rechaza 2026-13-45 o 2026-02-30). */
function esFechaISOValida(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

function hoyLocalISO(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Cantidad de días del rango, ambos extremos incluidos. */
function diasEnRango(desde, hasta) {
  const ms = Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`);
  return Math.round(ms / 86400000) + 1;
}

module.exports = { esFechaISOValida, hoyLocalISO, diasEnRango, pad };
