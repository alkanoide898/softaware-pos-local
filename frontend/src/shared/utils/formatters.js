const clpFormatter = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Formatea un monto numérico entero a Pesos Chilenos sin decimales (ej: 12990 -> "$12.990").
 * @param {number|string} value
 * @returns {string}
 */
export function formatCLP(value) {
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return '$0';
  return clpFormatter.format(Math.round(numeric));
}

/**
 * Convierte fechas de SQLite ("2026-12-19 19:45:00") o ISO a objeto Date local.
 * @returns {Date|null}
 */
function parseLocalDate(dateInput) {
  if (!dateInput) return null;
  const normalized =
    typeof dateInput === 'string' && !dateInput.includes('T')
      ? dateInput.replace(' ', 'T')
      : dateInput;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Hora corta para comandas (ej: "19:45"). */
export function formatHoraCL(dateInput) {
  const date = parseLocalDate(dateInput);
  if (!date) return '--:--';
  return new Intl.DateTimeFormat('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
}

/** Minutos transcurridos desde una fecha (para mostrar cuánto lleva esperando un pedido). */
export function minutosDesde(dateInput, now = Date.now()) {
  const date = parseLocalDate(dateInput);
  if (!date) return 0;
  return Math.max(0, Math.floor((now - date.getTime()) / 60000));
}

/**
 * Formatea una fecha SQLite o ISO al formato chileno legible (ej: "19-12-2026 19:45").
 * @param {string|Date} dateInput
 * @returns {string}
 */
export function formatDateTimeCL(dateInput) {
  if (!dateInput) return '-';
  const date = parseLocalDate(dateInput);
  if (!date) return String(dateInput);

  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}
