import { AlertTriangle } from 'lucide-react';
import { formatCantidad } from '../formatCantidad';

/** Banner superior que lista los insumos activos en nivel crítico (stock_actual <= stock_minimo). */
export function StockAlertBanner({ alertas, total }) {
  if (!total) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-950 shadow-sm"
    >
      <div className="w-11 h-11 shrink-0 rounded-xl bg-rose-600 text-white flex items-center justify-center">
        <AlertTriangle className="w-6 h-6" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-extrabold text-base sm:text-lg leading-snug">
          {total === 1
            ? '1 insumo está en nivel crítico de stock'
            : `${total} insumos están en nivel crítico de stock`}
        </div>
        <p className="text-sm text-rose-800 mt-0.5">
          Repón pronto antes de que se agoten:
        </p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {alertas.map((insumo) => (
            <li
              key={insumo.id}
              className="inline-flex items-baseline gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-sm"
            >
              <span className="font-bold text-rose-900">{insumo.nombre}</span>
              <span className="text-rose-700 tabular-nums">
                {formatCantidad(insumo.stock_actual)} {insumo.unidad}
              </span>
              <span className="text-xs text-rose-500">
                (mín. {formatCantidad(insumo.stock_minimo)} {insumo.unidad})
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
