import { formatCLP } from '../../../shared/utils/formatters';

/** Interpreta el texto del campo como entero >= 0; devuelve null si está vacío o no es válido. */
export function parseMontoPagado(texto) {
  if (texto === undefined || texto === null || String(texto).trim() === '') return null;
  const n = Number(texto);
  return Number.isInteger(n) && n >= 0 ? n : NaN;
}

const RAPIDOS = [10000, 20000];

/**
 * Calculadora de vuelto para pagos en efectivo. Informativa: el servidor recalcula el vuelto.
 * `value` es el texto del campo; `onChange` recibe el nuevo texto.
 */
export function VueltoCalculator({ total, value, onChange }) {
  const monto = parseMontoPagado(value);
  const invalido = Number.isNaN(monto);
  const insuficiente = monto !== null && !invalido && monto < total;
  const vuelto = monto !== null && !invalido && !insuficiente ? monto - total : null;

  return (
    <div className="space-y-2.5 rounded-2xl border-2 border-brand-100 bg-cream-50 p-3.5">
      <label htmlFor="pos-paga-con" className="block text-sm font-extrabold text-ink-700">
        Paga con ($) <span className="font-medium text-ink-400">(opcional)</span>
      </label>
      <input
        id="pos-paga-con"
        type="number"
        inputMode="numeric"
        min="0"
        step="1"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Monto recibido"
        className="w-full rounded-2xl border-2 border-brand-100 bg-white px-3.5 py-3 text-base font-semibold text-ink-900 outline-none transition placeholder:font-medium placeholder:text-ink-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onChange(String(total))}
          disabled={total <= 0}
          className="rounded-xl border-2 border-brand-100 bg-white px-4 py-2.5 text-sm font-extrabold text-ink-700 transition-all hover:border-brand-300 hover:bg-brand-50 active:scale-[0.97] disabled:opacity-50"
        >
          Exacto
        </button>
        {RAPIDOS.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(String(v))}
            className="rounded-xl border-2 border-brand-100 bg-white px-4 py-2.5 text-sm font-extrabold text-ink-700 transition-all hover:border-brand-300 hover:bg-brand-50 active:scale-[0.97]"
          >
            {formatCLP(v)}
          </button>
        ))}
      </div>

      {invalido && <p className="text-sm font-bold text-rose-700">Ingresa un monto entero válido.</p>}
      {insuficiente && (
        <p className="text-sm font-bold text-rose-700" role="alert">
          Monto insuficiente: faltan {formatCLP(total - monto)}.
        </p>
      )}
      {vuelto !== null && (
        <div className="flex items-baseline justify-between gap-3 rounded-xl bg-emerald-50 px-3 py-2 pt-2 ring-1 ring-emerald-100">
          <span className="text-sm font-extrabold text-emerald-800">Vuelto a entregar</span>
          <span className="text-3xl font-extrabold tabular-nums text-emerald-700">
            {formatCLP(vuelto)}
          </span>
        </div>
      )}
    </div>
  );
}
