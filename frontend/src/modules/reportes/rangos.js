const pad = (n) => String(n).padStart(2, '0');

export const MAX_DIAS_RANGO = 366;

export function aISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function sumarDias(date, dias) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + dias);
  return d;
}

/** Rangos rápidos calculados con la fecha local actual. */
export function getPresets(ahora = new Date()) {
  const hoy = aISO(ahora);
  const ayer = aISO(sumarDias(ahora, -1));
  return [
    { id: 'hoy', label: 'Hoy', desde: hoy, hasta: hoy },
    { id: 'ayer', label: 'Ayer', desde: ayer, hasta: ayer },
    { id: '7dias', label: '7 días', desde: aISO(sumarDias(ahora, -6)), hasta: hoy },
    { id: 'mes', label: 'Este mes', desde: aISO(new Date(ahora.getFullYear(), ahora.getMonth(), 1)), hasta: hoy },
  ];
}

/** Id del preset que coincide exactamente con el rango, o null si es personalizado. */
export function presetActivo({ desde, hasta }) {
  return getPresets().find((p) => p.desde === desde && p.hasta === hasta)?.id || null;
}

export function diasEntre(desde, hasta) {
  const ms = Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`);
  return Math.round(ms / 86400000) + 1;
}

/** Devuelve un mensaje de error si el rango no es consultable, o '' si es válido. */
export function validarRango({ desde, hasta }) {
  if (!desde || !hasta) return 'Indica las fechas "desde" y "hasta".';
  if (desde > hasta) return 'La fecha "desde" no puede ser posterior a "hasta".';
  if (diasEntre(desde, hasta) > MAX_DIAS_RANGO) return `El rango no puede superar los ${MAX_DIAS_RANGO} días.`;
  return '';
}
