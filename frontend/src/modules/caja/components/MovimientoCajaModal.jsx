import { useState } from 'react';
import { Modal } from '../../../shared/components/Modal';
import { Alert } from '../../../shared/components/Alert';

const TIPOS = [
  { value: 'ingreso', label: 'Ingreso', className: 'bg-emerald-600 text-white border-emerald-600' },
  { value: 'egreso', label: 'Egreso', className: 'bg-rose-600 text-white border-rose-600' },
];

const inputClass =
  'w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none';

/** Modal para registrar un ingreso o egreso de efectivo en el turno abierto. */
export function MovimientoCajaModal({ onSave, onClose }) {
  const [tipo, setTipo] = useState('ingreso');
  const [monto, setMonto] = useState('');
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const montoNum = Number(monto);
    if (monto.trim() === '' || !Number.isInteger(montoNum) || montoNum <= 0) {
      setError('El monto debe ser un número entero mayor a 0.');
      return;
    }
    if (motivo.trim() === '') {
      setError('El motivo es obligatorio.');
      return;
    }
    setSaving(true);
    try {
      await onSave({ tipo, monto: montoNum, motivo: motivo.trim() });
    } catch (err) {
      setError(err.message || 'No se pudo registrar el movimiento.');
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Registrar movimiento de caja"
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
            form="movimiento-caja-form"
            disabled={saving}
            className="btn-touch bg-brand-600 hover:bg-brand-700 text-white"
          >
            {saving ? 'Registrando...' : 'Registrar'}
          </button>
        </div>
      }
    >
      <form id="movimiento-caja-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && <Alert type="error">{error}</Alert>}

        <div className="grid grid-cols-2 gap-2">
          {TIPOS.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTipo(t.value)}
              className={`py-3 rounded-xl text-sm font-bold border-2 transition active:scale-[0.97] ${
                tipo === t.value ? t.className : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="mc-monto" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Monto (CLP)
          </label>
          <input
            id="mc-monto"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            autoFocus
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="mc-motivo" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Motivo
          </label>
          <textarea
            id="mc-motivo"
            rows={2}
            maxLength={200}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ej: compra de hielo, depósito de cambio"
            className={inputClass}
          />
        </div>
      </form>
    </Modal>
  );
}
