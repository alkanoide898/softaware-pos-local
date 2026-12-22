import { RefreshCw } from 'lucide-react';
import { Modal } from '../../../shared/components/Modal';
import { Alert } from '../../../shared/components/Alert';
import { formatDateTimeCL } from '../../../shared/utils/formatters';
import { formatCantidad } from '../formatCantidad';

const TIPO_BADGE = {
  entrada: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  salida: 'bg-rose-100 text-rose-800 border-rose-200',
  ajuste: 'bg-sky-100 text-sky-800 border-sky-200',
};

const TIPO_LABEL = {
  entrada: 'Entrada',
  salida: 'Salida / Merma',
  ajuste: 'Ajuste',
};

/** Historial de movimientos de un insumo dentro de un modal. */
export function HistorialModal({ insumo, movimientos, loading, error, onRefresh, onClose }) {
  return (
    <Modal
      title={`Historial · ${insumo.nombre}`}
      onClose={onClose}
      footer={
        <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="btn-touch bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-touch bg-slate-900 hover:bg-slate-800 text-white"
          >
            Cerrar
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-sm text-slate-600">
            Stock actual:{' '}
            <strong className="text-slate-900 tabular-nums">
              {formatCantidad(insumo.stock_actual)} {insumo.unidad}
            </strong>
          </span>
          <span className="text-xs text-slate-500">
            Mínimo: {formatCantidad(insumo.stock_minimo)} {insumo.unidad}
          </span>
        </div>

        {error && <Alert type="error">{error}</Alert>}

        {loading && movimientos.length === 0 ? (
          <p className="text-center text-slate-500 py-8">Cargando movimientos...</p>
        ) : movimientos.length === 0 ? (
          <div className="text-center text-slate-500 py-8 border border-dashed border-slate-300 rounded-xl">
            Este insumo aún no tiene movimientos registrados.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {movimientos.map((mov) => (
              <li key={mov.id} className="p-3 flex items-start justify-between gap-3 bg-white">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-lg border text-xs font-bold ${
                        TIPO_BADGE[mov.tipo] || 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {TIPO_LABEL[mov.tipo] || mov.tipo}
                    </span>
                    <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                      {mov.tipo === 'entrada' ? '+' : mov.tipo === 'salida' ? '−' : '='}{' '}
                      {formatCantidad(mov.cantidad)} {insumo.unidad}
                    </span>
                  </div>
                  {mov.motivo && (
                    <p className="text-sm text-slate-700 mt-1 break-words">Motivo: {mov.motivo}</p>
                  )}
                  <p className="text-xs text-slate-500 mt-1">
                    {formatDateTimeCL(mov.creado_en)}
                    {mov.usuario_nombre ? ` · ${mov.usuario_nombre}` : ''}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
