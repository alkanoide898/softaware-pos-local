import { Clock, MapPin, Phone, StickyNote } from 'lucide-react';
import { formatHoraCL, minutosDesde } from '../../../shared/utils/formatters';
import { TIPO_ENTREGA_LABELS } from '../pedidosConstants';

const TIPO_STYLE = {
  local: 'bg-violet-100 text-violet-800 border-violet-200',
  retiro: 'bg-sky-100 text-sky-800 border-sky-200',
  delivery: 'bg-orange-100 text-orange-800 border-orange-200',
};

function esperaStyle(minutos, estado) {
  if (estado === 'listo') return 'text-emerald-700';
  if (minutos >= 20) return 'text-rose-700';
  if (minutos >= 10) return 'text-amber-700';
  return 'text-slate-600';
}

/**
 * Comanda de cocina: legible a distancia (número de orden, cantidades y notas grandes)
 * con un único botón de acción para avanzar el estado.
 */
export function ComandaCard({ pedido, now, isNew, action, busy, onAdvance }) {
  const minutos = minutosDesde(pedido.creado_en, now);

  return (
    <article
      className={`bg-white rounded-2xl border-2 shadow-sm overflow-hidden ${
        isNew ? 'border-brand-600 ring-4 ring-brand-200 animate-pulse' : 'border-slate-200'
      }`}
    >
      <header className="flex items-start justify-between gap-3 px-4 py-3 bg-slate-900 text-white">
        <div>
          <div className="text-4xl font-black leading-none">#{pedido.numero_orden}</div>
          <div className="mt-1 text-sm text-slate-300 font-medium truncate max-w-[12rem]">
            {pedido.cliente_nombre}
          </div>
        </div>
        <div className="text-right">
          <span
            className={`inline-block px-3 py-1 rounded-lg border text-sm font-extrabold uppercase ${TIPO_STYLE[pedido.tipo_entrega]}`}
          >
            {TIPO_ENTREGA_LABELS[pedido.tipo_entrega]}
          </span>
          <div className="mt-1.5 flex items-center justify-end gap-1.5 text-slate-300 text-sm">
            <Clock className="w-4 h-4" />
            {formatHoraCL(pedido.creado_en)}
          </div>
        </div>
      </header>

      <div className="px-4 py-3 space-y-3">
        <div className={`text-sm font-bold ${esperaStyle(minutos, pedido.estado)}`}>
          {pedido.estado === 'listo' ? 'Esperando entrega · ' : 'Esperando · '}
          {minutos} min
        </div>

        <ul className="space-y-2">
          {pedido.items.map((item) => (
            <li key={item.id} className="flex items-baseline gap-3">
              <span className="min-w-[3.25rem] text-right text-3xl font-black text-brand-700 tabular-nums">
                {item.cantidad}×
              </span>
              <div className="min-w-0">
                <span className="text-xl font-bold text-slate-900 leading-snug">{item.producto_nombre}</span>
                {item.extras?.length > 0 && (
                  <ul className="mt-1 space-y-0.5">
                    {item.extras.map((e) => (
                      <li key={e.id} className="text-lg font-extrabold text-amber-800 leading-snug">
                        + {e.nombre_extra}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ul>

        {pedido.notas && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-100 border-2 border-amber-300 text-amber-950">
            <StickyNote className="w-6 h-6 shrink-0 mt-0.5" />
            <p className="text-lg font-bold leading-snug break-words">{pedido.notas}</p>
          </div>
        )}

        {pedido.tipo_entrega === 'delivery' && (
          <div className="text-sm text-slate-600 space-y-0.5">
            {pedido.direccion_entrega && (
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 shrink-0" />
                {pedido.direccion_entrega}
              </div>
            )}
            {pedido.cliente_telefono && (
              <div className="flex items-center gap-1.5">
                <Phone className="w-4 h-4 shrink-0" />
                {pedido.cliente_telefono}
              </div>
            )}
          </div>
        )}
      </div>

      <footer className="px-4 pb-4">
        {action ? (
          <button
            type="button"
            onClick={() => onAdvance(pedido)}
            disabled={busy}
            className={`btn-touch w-full py-5 text-xl text-white shadow-sm ${action.className}`}
          >
            {busy ? 'Guardando...' : action.label}
          </button>
        ) : (
          <div className="w-full py-4 text-center text-base font-semibold text-slate-500 bg-slate-100 rounded-xl">
            {pedido.estado === 'listo' ? 'Listo para entregar' : 'Esperando a cocina'}
          </div>
        )}
      </footer>
    </article>
  );
}
