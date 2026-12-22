/** Etiquetas y estilos compartidos por las vistas del módulo Pedidos. */

export const ESTADO_LABELS = {
  pendiente: 'Pendiente',
  en_preparacion: 'En preparación',
  listo: 'Listo',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

export const ESTADO_BADGE = {
  pendiente: 'bg-amber-100 text-amber-800 border-amber-200',
  en_preparacion: 'bg-sky-100 text-sky-800 border-sky-200',
  listo: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  entregado: 'bg-brand-100/70 text-ink-700 border-brand-200',
  cancelado: 'bg-rose-100 text-rose-800 border-rose-200',
};

export const TIPO_ENTREGA_OPTIONS = [
  { value: 'local', label: 'Local' },
  { value: 'retiro', label: 'Retiro' },
  { value: 'delivery', label: 'Delivery' },
];

export const TIPO_ENTREGA_LABELS = { local: 'Local', retiro: 'Retiro', delivery: 'Delivery' };

export const METODO_PAGO_OPTIONS = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'debito', label: 'Débito' },
  { value: 'credito', label: 'Crédito' },
  { value: 'transferencia', label: 'Transferencia' },
];

export const METODO_PAGO_LABELS = {
  efectivo: 'Efectivo',
  debito: 'Débito',
  credito: 'Crédito',
  transferencia: 'Transferencia',
};

/** Fecha de hoy en formato AAAA-MM-DD según la hora local del equipo. */
export function fechaHoyISO() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}
