import { AlertTriangle, History, Minus, Pencil, Plus } from 'lucide-react';
import { formatCantidad } from '../formatCantidad';

/** Listado de insumos con filtro rápido y acciones de stock. Presentacional: la lógica vive en la página. */
export function InsumosPanel({
  insumos,
  totalInsumos,
  filtro,
  onFiltroChange,
  onCreate,
  onCreateMovimiento,
  onEdit,
  onHistorial,
}) {
  const chipClass = (active, danger = false) =>
    `px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${
      active
        ? danger
          ? 'bg-rose-600 text-white shadow-sm'
          : 'bg-ink-900 text-white shadow-sm'
        : 'bg-white text-ink-700 border border-brand-200 hover:bg-brand-50'
    }`;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filtro de stock">
          <button
            type="button"
            role="tab"
            aria-selected={filtro === 'todos'}
            onClick={() => onFiltroChange('todos')}
            className={chipClass(filtro === 'todos')}
          >
            Todos ({totalInsumos})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filtro === 'bajo'}
            onClick={() => onFiltroChange('bajo')}
            className={chipClass(filtro === 'bajo', true)}
          >
            <AlertTriangle className="w-4 h-4 inline-block mr-1.5 -mt-0.5" />
            Solo stock bajo
          </button>
        </div>

        <button type="button" onClick={onCreate} className="btn-touch bg-brand-600 hover:bg-brand-700 text-white">
          <Plus className="w-5 h-5" />
          Nuevo insumo
        </button>
      </div>

      {insumos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-brand-200 p-10 text-center text-ink-500">
          {totalInsumos === 0
            ? 'Aún no hay insumos registrados. Crea el primero para controlar su stock.'
            : 'Ningún insumo está en nivel crítico de stock.'}
        </div>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {insumos.map((insumo) => {
            const bajo = insumo.stock_bajo;
            const inactivo = !insumo.activo;
            return (
              <li
                key={insumo.id}
                className={`bg-white rounded-2xl border shadow-sm p-4 flex flex-col gap-3 ${
                  inactivo
                    ? 'border-brand-100 opacity-70'
                    : bajo
                      ? 'border-rose-300 bg-rose-50/40'
                      : 'border-brand-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-lg text-ink-900 leading-snug">{insumo.nombre}</h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          inactivo
                            ? 'bg-cream-200 text-ink-600 border-brand-100'
                            : bajo
                              ? 'bg-rose-100 text-rose-800 border-rose-200'
                              : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        {inactivo ? 'Inactivo' : bajo ? 'Stock bajo' : 'OK'}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <div>
                        <div className="text-xs font-semibold text-ink-500 uppercase tracking-wide">
                          Stock actual
                        </div>
                        <div
                          className={`text-2xl font-extrabold tabular-nums leading-tight ${
                            bajo && !inactivo ? 'text-rose-700' : 'text-ink-900'
                          }`}
                        >
                          {formatCantidad(insumo.stock_actual)}{' '}
                          <span className="text-base font-bold text-ink-600">{insumo.unidad}</span>
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-ink-500 uppercase tracking-wide">
                          Stock mínimo
                        </div>
                        <div className="text-base font-bold text-ink-700 tabular-nums leading-tight pt-0.5">
                          {formatCantidad(insumo.stock_minimo)} {insumo.unidad}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onCreateMovimiento(insumo, 'entrada')}
                    disabled={inactivo}
                    title={inactivo ? 'El insumo está inactivo' : undefined}
                    className="btn-touch flex-1 min-w-[8.5rem] text-sm bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                    Entrada
                  </button>
                  <button
                    type="button"
                    onClick={() => onCreateMovimiento(insumo, 'salida')}
                    disabled={inactivo}
                    title={inactivo ? 'El insumo está inactivo' : undefined}
                    className="btn-touch flex-1 min-w-[8.5rem] text-sm bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-40"
                  >
                    <Minus className="w-4 h-4" />
                    Salida / Merma
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(insumo)}
                    aria-label={`Editar ${insumo.nombre}`}
                    className="btn-touch text-sm bg-white border border-brand-200 text-ink-700 hover:bg-brand-50 px-4"
                  >
                    <Pencil className="w-4 h-4" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onHistorial(insumo)}
                    aria-label={`Historial de movimientos de ${insumo.nombre}`}
                    className="btn-touch text-sm bg-white border border-brand-200 text-ink-700 hover:bg-brand-50 px-4"
                  >
                    <History className="w-4 h-4" />
                    Historial
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
