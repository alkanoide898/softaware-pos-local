import { RefreshCw } from 'lucide-react';
import { getPresets, presetActivo } from '../rangos';

const TABS = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'productos', label: 'Productos y Extras' },
  { id: 'operacion', label: 'Operación y Caja' },
  { id: 'respaldos', label: 'Respaldos y Exportar' },
];

const dateInputClass =
  'px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none';

/** Barra fija: rangos rápidos, fechas personalizadas, recarga y pestañas. */
export function ReportesToolbar({ rango, onRangoChange, rangoError, onRecargar, loading, tab, onTabChange, top }) {
  const activo = presetActivo(rango);

  return (
    <div className="sticky z-20 -mx-3 sm:-mx-6 px-3 sm:px-6 bg-slate-50/95 backdrop-blur border-b border-slate-200" style={{ top }}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 pb-2">
        <div role="group" aria-label="Rangos rápidos" className="inline-flex rounded-xl bg-slate-200/70 p-1">
          {getPresets().map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={activo === p.id}
              onClick={() => onRangoChange({ desde: p.desde, hasta: p.hasta })}
              className={`px-3.5 py-2 rounded-lg text-sm font-bold transition ${
                activo === p.id ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-700 hover:bg-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-600">
          <label htmlFor="rep-desde" className="font-semibold">
            Desde
          </label>
          <input
            id="rep-desde"
            type="date"
            value={rango.desde}
            max={rango.hasta || undefined}
            onChange={(e) => onRangoChange({ ...rango, desde: e.target.value })}
            className={dateInputClass}
          />
          <label htmlFor="rep-hasta" className="font-semibold">
            Hasta
          </label>
          <input
            id="rep-hasta"
            type="date"
            value={rango.hasta}
            min={rango.desde || undefined}
            onChange={(e) => onRangoChange({ ...rango, hasta: e.target.value })}
            className={dateInputClass}
          />
        </div>

        <button
          type="button"
          onClick={onRecargar}
          disabled={loading || Boolean(rangoError)}
          className="btn-touch !py-2 !px-4 text-sm bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 sm:ml-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Recargar
        </button>
      </div>

      {rangoError && (
        <p className="text-sm font-semibold text-rose-700 pb-2" role="alert">
          {rangoError}
        </p>
      )}

      <div role="tablist" aria-label="Secciones del tablero" className="flex gap-1 overflow-x-auto -mb-px">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="reportes-panel"
            onClick={() => onTabChange(t.id)}
            className={`px-4 py-2.5 text-sm font-bold whitespace-nowrap border-b-2 transition ${
              tab === t.id
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
