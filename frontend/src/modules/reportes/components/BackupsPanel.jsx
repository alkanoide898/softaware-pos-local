import { Database, Loader2, Plus, RefreshCw } from 'lucide-react';
import { formatDateTimeCL } from '../../../shared/utils/formatters';

function formatTamano(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

/** Sección de respaldos locales de SQLite: crear uno nuevo y listar los últimos. */
export function BackupsPanel({ backups, loading, creating, onCrear, onRefresh }) {
  return (
    <section
      aria-labelledby="respaldos-titulo"
      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h2 id="respaldos-titulo" className="text-base font-bold text-slate-900">
              Respaldos de base de datos
            </h2>
            <p className="text-xs text-slate-500">
              Copias locales de SQLite guardadas en el servidor del local.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading || creating}
            className="btn-touch bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
          <button
            type="button"
            onClick={onCrear}
            disabled={creating || loading}
            className="btn-touch bg-brand-600 text-white hover:bg-brand-700"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-5 h-5" />}
            {creating ? 'Creando respaldo...' : 'Crear respaldo ahora'}
          </button>
        </div>
      </div>

      {loading && backups.length === 0 ? (
        <p className="text-sm text-slate-500 py-10 text-center">Cargando respaldos...</p>
      ) : backups.length === 0 ? (
        <div className="py-10 px-5 text-center">
          <p className="text-sm font-semibold text-slate-700">Aún no hay respaldos guardados.</p>
          <p className="text-xs text-slate-500 mt-1">
            Presiona «Crear respaldo ahora» para generar una copia segura de la base de datos.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Archivo</th>
                <th className="px-5 py-3 text-right">Tamaño</th>
                <th className="px-5 py-3 text-right">Fecha de creación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {backups.map((backup) => (
                <tr key={backup.nombre} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3 font-mono text-xs sm:text-sm text-slate-800 break-all">
                    {backup.nombre}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-slate-700 whitespace-nowrap">
                    {formatTamano(backup.tamano)}
                  </td>
                  <td className="px-5 py-3 text-right text-slate-600 whitespace-nowrap">
                    {formatDateTimeCL(backup.creado_en)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
