import { useState } from 'react';
import { Modal } from '../../../shared/components/Modal';
import { Alert } from '../../../shared/components/Alert';
import { formatCLP } from '../../../shared/utils/formatters';

const inputClass =
  'w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none';

/** Modal de cierre de turno con cuadratura en vivo (contado - esperado). */
export function CerrarCajaModal({ turno, onSave, onClose }) {
  const [contado, setContado] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const contadoNum = contado.trim() === '' ? null : Number(contado);
  const contadoValido = contadoNum !== null && Number.isInteger(contadoNum) && contadoNum >= 0;
  const diferencia = contadoValido ? contadoNum - turno.efectivo_esperado : null;

  const estado =
    diferencia === null
      ? null
      : diferencia === 0
        ? { text: 'Caja cuadrada', cls: 'bg-emerald-50 border-emerald-200 text-emerald-800' }
        : diferencia > 0
          ? { text: `Sobrante de ${formatCLP(diferencia)}`, cls: 'bg-sky-50 border-sky-200 text-sky-800' }
          : { text: `Faltante de ${formatCLP(-diferencia)}`, cls: 'bg-rose-50 border-rose-200 text-rose-800' };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!contadoValido) {
      setError('El efectivo contado debe ser un número entero mayor o igual a 0.');
      return;
    }
    setSaving(true);
    try {
      await onSave({ efectivo_contado: contadoNum, observaciones: observaciones.trim() });
    } catch (err) {
      setError(err.message || 'No se pudo cerrar la caja.');
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Cerrar caja"
      onClose={saving ? () => {} : onClose}
      footer={
        <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="btn-touch bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="cerrar-caja-form"
            disabled={saving}
            className="btn-touch bg-slate-900 hover:bg-slate-800 text-white"
          >
            {saving ? 'Cerrando...' : 'Cerrar caja'}
          </button>
        </div>
      }
    >
      <form id="cerrar-caja-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && <Alert type="error">{error}</Alert>}

        <div className="flex items-baseline justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-sm font-semibold text-slate-600">Efectivo esperado</span>
          <span className="text-xl font-extrabold text-slate-900 tabular-nums">
            {formatCLP(turno.efectivo_esperado)}
          </span>
        </div>

        <div>
          <label htmlFor="cc-contado" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Efectivo contado (CLP)
          </label>
          <input
            id="cc-contado"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            autoFocus
            value={contado}
            onChange={(e) => setContado(e.target.value)}
            className={inputClass}
          />
        </div>

        {estado && (
          <div className={`p-3 rounded-xl border font-bold flex justify-between gap-3 ${estado.cls}`}>
            <span>{estado.text}</span>
            <span className="tabular-nums">
              {diferencia > 0 ? '+' : ''}
              {formatCLP(diferencia)}
            </span>
          </div>
        )}

        <div>
          <label htmlFor="cc-obs" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Observaciones <span className="font-normal text-slate-400">(opcional)</span>
          </label>
          <textarea
            id="cc-obs"
            rows={2}
            maxLength={500}
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            className={inputClass}
          />
        </div>
      </form>
    </Modal>
  );
}
