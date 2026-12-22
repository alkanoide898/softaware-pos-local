import { useState } from 'react';
import { formatCLP } from '../../../shared/utils/formatters';
import { etiquetaHora, horaPunta } from '../resumenHumano';

/**
 * Ventas por hora (00:00 a 23:00) en HTML/CSS puro. La hora punta va resaltada; al pasar el
 * mouse, enfocar (teclado) o tocar una barra se muestra su detalle en la franja superior.
 */
export function HoraChart({ porHora }) {
  const [activa, setActiva] = useState(null);
  const punta = horaPunta(porHora);
  const max = Math.max(1, ...porHora.map((h) => h.total));
  const mostrada = porHora[activa ?? punta?.hora ?? -1] || null;

  return (
    <div className="px-5 py-4">
      <div className="min-h-[2.5rem] text-sm text-slate-700 mb-2" aria-live="polite">
        {mostrada && mostrada.pedidos > 0 ? (
          <>
            <strong className="text-slate-900">
              {etiquetaHora(mostrada.hora)} – {etiquetaHora((mostrada.hora + 1) % 24)}
            </strong>
            {' · '}
            {mostrada.pedidos} {mostrada.pedidos === 1 ? 'pedido' : 'pedidos'} ·{' '}
            <strong className="tabular-nums">{formatCLP(mostrada.total)}</strong>
            {punta && mostrada.hora === punta.hora && (
              <span className="ml-2 text-xs font-bold text-brand-700 bg-brand-50 border border-brand-200 rounded-full px-2 py-0.5">
                Hora punta
              </span>
            )}
          </>
        ) : mostrada ? (
          <span className="text-slate-500">{etiquetaHora(mostrada.hora)}: sin ventas</span>
        ) : (
          <span className="text-slate-500">Sin ventas en el periodo.</span>
        )}
      </div>

      <div className="overflow-x-auto">
        <div className="flex items-end gap-1 h-44 min-w-[28rem]" onMouseLeave={() => setActiva(null)}>
          {porHora.map((h) => {
            const esPunta = punta && h.hora === punta.hora;
            const alto = h.total > 0 ? Math.max(4, (h.total / max) * 100) : 0;
            return (
              <button
                key={h.hora}
                type="button"
                title={`${etiquetaHora(h.hora)}: ${h.pedidos} pedidos · ${formatCLP(h.total)}`}
                aria-label={`${etiquetaHora(h.hora)}: ${h.pedidos} pedidos, ${formatCLP(h.total)}`}
                onMouseEnter={() => setActiva(h.hora)}
                onFocus={() => setActiva(h.hora)}
                onClick={() => setActiva(h.hora)}
                className="group flex-1 h-full flex items-end rounded-t outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <span
                  className={`block w-full rounded-t transition-colors ${
                    h.total === 0
                      ? 'bg-slate-100 h-px'
                      : esPunta
                        ? 'bg-brand-600'
                        : 'bg-brand-200 group-hover:bg-brand-500 group-focus-visible:bg-brand-500'
                  }`}
                  style={h.total > 0 ? { height: `${alto}%` } : undefined}
                />
              </button>
            );
          })}
        </div>
        <div className="flex gap-1 min-w-[28rem] mt-1.5 text-[10px] text-slate-500 tabular-nums">
          {porHora.map((h) => (
            <span key={h.hora} className="flex-1 text-center">
              {h.hora % 3 === 0 ? pad2(h.hora) : ''}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const pad2 = (n) => String(n).padStart(2, '0');
