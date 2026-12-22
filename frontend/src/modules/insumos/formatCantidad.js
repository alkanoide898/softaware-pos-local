/** Formatea cantidades de stock (REAL) sin decimales innecesarios, ej: 12.5 -> "12,5". */
export function formatCantidad(value) {
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return '0';
  return new Intl.NumberFormat('es-CL', { maximumFractionDigits: 3 }).format(numeric);
}
