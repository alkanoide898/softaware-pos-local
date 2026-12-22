import { Plus, Pencil } from 'lucide-react';
import { formatCLP } from '../../../shared/utils/formatters';

/** Interruptor grande Disponible / Agotado para un extra. */
function DisponibilidadSwitch({ extra, busy, onToggle }) {
  const disponible = extra.disponible;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={disponible}
      aria-label={`${extra.nombre}: ${disponible ? 'disponible' : 'agotado'}. Tocar para cambiar`}
      disabled={busy}
      onClick={() => onToggle(extra)}
      className={`btn-touch flex-1 text-sm ${
        disponible
          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
          : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
      }`}
    >
      <span
        className={`inline-block w-3 h-3 rounded-full ${disponible ? 'bg-white' : 'bg-rose-500'}`}
        aria-hidden="true"
      />
      {busy ? 'Guardando...' : disponible ? 'Disponible' : 'Agotado'}
    </button>
  );
}

/** Listado de ingredientes extras con edición y disponibilidad. Presentacional: la lógica vive en la página. */
export function ExtrasPanel({ extras, busyIds, onCreate, onEdit, onToggleDisponible }) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Ingredientes extras que se pueden agregar a los productos con costo adicional. Los agotados no
          aparecen al tomar pedidos.
        </p>
        <button type="button" onClick={onCreate} className="btn-touch bg-brand-600 hover:bg-brand-700 text-white">
          <Plus className="w-5 h-5" />
          Nuevo extra
        </button>
      </div>

      {extras.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          Aún no hay extras. Crea el primero para asignarlo a los productos que lo permitan.
        </div>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {extras.map((e) => (
            <li
              key={e.id}
              className={`bg-white rounded-2xl border shadow-sm p-4 flex flex-col gap-3 ${
                e.disponible ? 'border-slate-200' : 'border-rose-200 bg-rose-50/30'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-900 truncate">{e.nombre}</div>
                  <div className="text-sm text-slate-600 mt-0.5">
                    <span className="text-lg font-extrabold text-slate-900">{formatCLP(e.precio)}</span>{' '}
                    adicional
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <DisponibilidadSwitch
                  extra={e}
                  busy={busyIds.has(e.id)}
                  onToggle={onToggleDisponible}
                />
                <button
                  type="button"
                  onClick={() => onEdit(e)}
                  aria-label={`Editar ${e.nombre}`}
                  className="btn-touch bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 px-4"
                >
                  <Pencil className="w-5 h-5" />
                  <span className="hidden sm:inline">Editar</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
