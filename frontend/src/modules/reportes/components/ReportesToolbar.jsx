import { RefreshCw } from 'lucide-react';
import { getPresets, presetActivo } from '../rangos';

const TABS = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'productos', label: 'Productos y Extras' },
  { id: 'operacion', label: 'Operación y Caja' },
  { id: 'respaldos', label: 'Respaldos y Exportar' },
];

const dateInputClass =
  'rounded-xl border-2 border-brand-100 bg-white px-3 py-2 text-sm font-bold text-ink-800 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100';

/** Barra fija: rangos rápidos, fechas personalizadas, recarga y pestañas. */
export function ReportesToolbar({ rango, onRangoChange, rangoError, onRecargar, loading, tab, onTabChange, top }) {
  const activo = presetActivo(rango);

  return (
    <div
      className="sticky z-20 -mx-3 border-b-2 border-brand-100/80 bg-cream-50/90 px-3 shadow-[0_12px_30px_-24px_rgba(157,21,49,0.55)] backdrop-blur-md sm:-mx-6 sm:px-6"
      style={{ top }}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 pb-3 pt-3">
        <div
          role="group"
          aria-label="Rangos rápidos"
          className="inline-flex rounded-2xl border-2 border-brand-100 bg-white p-1 shadow-sm"
        >
          {getPresets().map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={activo === p.id}
              onClick={() => onRangoChange({ desde: p.desde, hasta: p.hasta })}
              className={`rounded-xl px-3.5 py-2 text-sm font-extrabold transition-all ${
                activo === p.id
                  ? 'bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-[0_8px_14px_-8px_rgba(225,29,63,0.8)]'
                  : 'text-ink-600 hover:bg-brand-50 hover:text-brand-700'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm text-ink-600">
          <label htmlFor="rep-desde" className="font-extrabold">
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
          <label htmlFor="rep-hasta" className="ml-1 font-extrabold">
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
          className="btn-touch btn-ghost !px-4 !py-2 text-sm sm:ml-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Recargar
        </button>
      </div>

      {rangoError && (
        <p className="pb-2 text-sm font-bold text-rose-700" role="alert">
          {rangoError}
        </p>
      )}

      <div role="tablist" aria-label="Secciones del tablero" className="flex gap-1.5 overflow-x-auto pb-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="reportes-panel"
            onClick={() => onTabChange(t.id)}
            className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-extrabold transition-all ${
              tab === t.id
                ? 'bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-[0_8px_14px_-8px_rgba(225,29,63,0.8)]'
                : 'text-ink-600 hover:bg-brand-50 hover:text-brand-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
