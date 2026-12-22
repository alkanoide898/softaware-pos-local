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
  return 'text-ink-500';
}

/**
 * Comanda de cocina: legible a distancia (número de orden, cantidades y notas grandes)
 * con un único botón de acción para avanzar el estado.
 */
export function ComandaCard({ pedido, now, isNew, action, busy, onAdvance }) {
  const minutos = minutosDesde(pedido.creado_en, now);

  return (
    <article
      className={`overflow-hidden rounded-3xl border-2 bg-white shadow-card transition-shadow ${
        isNew ? 'border-brand-500 ring-4 ring-brand-200 animate-pulse' : 'border-brand-100'
      }`}
    >
      <header className="flex items-start justify-between gap-3 bg-gradient-to-br from-ink-900 to-ink-800 px-4 py-3.5 text-cream-50">
        <div>
          <div className="font-display text-4xl font-bold leading-none">#{pedido.numero_orden}</div>
          <div className="mt-1 max-w-[12rem] truncate text-sm font-bold text-cream-200/80">
            {pedido.cliente_nombre}
          </div>
        </div>
        <div className="text-right">
          <span
            className={`inline-block rounded-lg border-2 px-3 py-1 text-sm font-extrabold uppercase ${TIPO_STYLE[pedido.tipo_entrega]}`}
          >
            {TIPO_ENTREGA_LABELS[pedido.tipo_entrega]}
          </span>
          <div className="mt-1.5 flex items-center justify-end gap-1.5 text-sm font-semibold text-cream-200/80">
            <Clock className="h-4 w-4" aria-hidden="true" />
            {formatHoraCL(pedido.creado_en)}
          </div>
        </div>
      </header>

      <div className="space-y-3 px-4 py-3">
        <div className={`text-sm font-extrabold ${esperaStyle(minutos, pedido.estado)}`}>
          {pedido.estado === 'listo' ? 'Esperando entrega · ' : 'Esperando · '}
          {minutos} min
        </div>

        <ul className="space-y-2">
          {pedido.items.map((item) => (
            <li key={item.id} className="flex items-baseline gap-3">
              <span className="min-w-[3.25rem] text-right text-3xl font-black tabular-nums text-brand-600">
                {item.cantidad}×
              </span>
              <div className="min-w-0">
                <span className="text-xl font-extrabold leading-snug text-ink-900">
                  {item.producto_nombre}
                </span>
                {item.extras?.length > 0 && (
                  <ul className="mt-1 space-y-0.5">
                    {item.extras.map((e) => (
                      <li key={e.id} className="text-lg font-extrabold leading-snug text-amber-800">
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
          <div className="flex items-start gap-2.5 rounded-2xl border-2 border-amber-300 bg-amber-50 p-3 text-amber-950">
            <StickyNote className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
            <p className="break-words text-lg font-extrabold leading-snug">{pedido.notas}</p>
          </div>
        )}

        {pedido.tipo_entrega === 'delivery' && (
          <div className="space-y-0.5 text-sm font-semibold text-ink-600">
            {pedido.direccion_entrega && (
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                {pedido.direccion_entrega}
              </div>
            )}
            {pedido.cliente_telefono && (
              <div className="flex items-center gap-1.5">
                <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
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
          <div className="w-full rounded-2xl bg-cream-100 py-4 text-center text-base font-extrabold text-ink-500">
            {pedido.estado === 'listo' ? 'Listo para entregar' : 'Esperando a cocina'}
          </div>
        )}
      </footer>
    </article>
  );
}
