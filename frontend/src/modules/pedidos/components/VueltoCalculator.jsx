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
    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
      <label htmlFor="pos-paga-con" className="block text-sm font-bold text-slate-700">
        Paga con ($) <span className="font-normal text-slate-400">(opcional)</span>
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
        className="w-full px-3.5 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none"
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onChange(String(total))}
          disabled={total <= 0}
          className="px-4 py-2.5 rounded-xl text-sm font-bold border-2 border-slate-200 bg-white text-slate-700 hover:border-slate-300 active:scale-[0.97] disabled:opacity-50"
        >
          Exacto
        </button>
        {RAPIDOS.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(String(v))}
            className="px-4 py-2.5 rounded-xl text-sm font-bold border-2 border-slate-200 bg-white text-slate-700 hover:border-slate-300 active:scale-[0.97]"
          >
            {formatCLP(v)}
          </button>
        ))}
      </div>

      {invalido && <p className="text-sm font-semibold text-rose-700">Ingresa un monto entero válido.</p>}
      {insuficiente && (
        <p className="text-sm font-bold text-rose-700" role="alert">
          Monto insuficiente: faltan {formatCLP(total - monto)}.
        </p>
      )}
      {vuelto !== null && (
        <div className="flex items-baseline justify-between gap-3 pt-1">
          <span className="text-sm font-bold text-slate-700">Vuelto a entregar</span>
          <span className="text-3xl font-extrabold text-emerald-700 tabular-nums">{formatCLP(vuelto)}</span>
        </div>
      )}
    </div>
  );
}
