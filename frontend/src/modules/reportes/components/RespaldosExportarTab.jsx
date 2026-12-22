import { Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { BackupsPanel } from './BackupsPanel';
import { Section } from './ui';

/** Descarga del CSV de ventas del rango seleccionado + panel de respaldos locales. */
export function RespaldosExportarTab({
  rango,
  rangoError,
  descargando,
  onDescargarCsv,
  backups,
  loadingBackups,
  creandoBackup,
  onCrearBackup,
  onRefreshBackups,
}) {
  const etiquetaRango = rango.desde === rango.hasta ? rango.desde : `${rango.desde} al ${rango.hasta}`;

  return (
    <div className="space-y-5">
      <Section title="Exportar ventas a CSV" subtitle="Listado de pedidos del rango seleccionado, listo para Excel">
        <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div className="text-sm min-w-0">
              <div className="font-semibold text-slate-900">reporte-ventas.csv</div>
              <div className="text-slate-500">
                Periodo: <strong className="text-slate-700">{etiquetaRango}</strong> · incluye pedidos de todos los estados
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onDescargarCsv}
            disabled={descargando || Boolean(rangoError)}
            className="btn-touch bg-brand-600 text-white hover:bg-brand-700"
          >
            {descargando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-5 h-5" />}
            {descargando ? 'Generando...' : 'Descargar CSV'}
          </button>
        </div>
      </Section>

      <BackupsPanel
        backups={backups}
        loading={loadingBackups}
        creating={creandoBackup}
        onCrear={onCrearBackup}
        onRefresh={onRefreshBackups}
      />
    </div>
  );
}
