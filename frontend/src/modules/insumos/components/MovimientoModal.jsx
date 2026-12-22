import { useState } from 'react';
import { Modal } from '../../../shared/components/Modal';
import { Alert } from '../../../shared/components/Alert';
import { formatCantidad } from '../formatCantidad';

const TIPOS = [
  { value: 'entrada', label: 'Entrada', className: 'bg-emerald-600 text-white border-emerald-600' },
  { value: 'salida', label: 'Salida / Merma', className: 'bg-rose-600 text-white border-rose-600' },
  { value: 'ajuste', label: 'Ajuste', className: 'bg-sky-600 text-white border-sky-600' },
];

/** Modal para registrar una entrada, salida/merma o ajuste de stock de un insumo. */
export function MovimientoModal({ insumo, tipoInicial = 'entrada', onSave, onClose }) {
  const [tipo, setTipo] = useState(tipoInicial);
  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const cantidadNum = cantidad.trim() === '' ? null : Number(cantidad);
  const cantidadValida =
    cantidadNum !== null &&
    Number.isFinite(cantidadNum) &&
    (tipo === 'ajuste' ? cantidadNum >= 0 : cantidadNum > 0);

  const nuevoStock =
    cantidadValida && tipo === 'entrada'
      ? insumo.stock_actual + cantidadNum
      : cantidadValida && tipo === 'salida'
        ? insumo.stock_actual - cantidadNum
        : cantidadValida && tipo === 'ajuste'
          ? cantidadNum
          : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!cantidadValida) {
      setError(
        tipo === 'ajuste'
          ? 'La cantidad del ajuste debe ser un número mayor o igual a 0.'
          : `La cantidad de ${tipo === 'entrada' ? 'entrada' : 'salida'} debe ser un número mayor a 0.`
      );
      return;
    }
    if (tipo === 'salida' && nuevoStock < 0) {
      setError(
        `Stock insuficiente: solo hay ${formatCantidad(insumo.stock_actual)} ${insumo.unidad} disponibles.`
      );
      return;
    }

    setSaving(true);
    try {
      await onSave({ tipo, cantidad: cantidadNum, motivo: motivo.trim() });
    } catch (err) {
      setError(err.message || 'No se pudo registrar el movimiento.');
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none';

  return (
    <Modal
      title={`${insumo.nombre} · Movimiento de stock`}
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
            form="movimiento-form"
            disabled={saving}
            className="btn-touch bg-brand-600 hover:bg-brand-700 text-white"
          >
            {saving
              ? 'Registrando...'
              : tipo === 'entrada'
                ? 'Registrar entrada'
                : tipo === 'salida'
                  ? 'Registrar salida'
                  : 'Guardar ajuste'}
          </button>
        </div>
      }
    >
      <form id="movimiento-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && <Alert type="error">{error}</Alert>}

        <div className="flex items-baseline justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-sm font-semibold text-slate-600">Stock actual</span>
          <span className="text-xl font-extrabold text-slate-900 tabular-nums">
            {formatCantidad(insumo.stock_actual)} {insumo.unidad}
          </span>
        </div>

        <div>
          <div className="block text-sm font-semibold text-slate-700 mb-1.5">Tipo de movimiento</div>
          <div className="grid grid-cols-3 gap-2">
            {TIPOS.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => {
                  setTipo(t.value);
                  setError('');
                }}
                className={`py-3 px-2 rounded-xl text-sm font-bold border-2 transition active:scale-[0.97] ${
                  tipo === t.value
                    ? t.className
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="mov-cantidad" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Cantidad ({insumo.unidad})
          </label>
          <input
            id="mov-cantidad"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            autoFocus
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            placeholder={tipo === 'ajuste' ? 'Stock real contado' : 'Ej: 2.5'}
            className={inputClass}
          />
          <p className="text-xs text-slate-500 mt-1">
            {tipo === 'entrada'
              ? 'Se sumará al stock actual.'
              : tipo === 'salida'
                ? 'Se restará al stock actual (no puede quedar negativo).'
                : 'Fijará el stock actual al valor indicado (conteo físico).'}
          </p>
          {nuevoStock !== null && nuevoStock >= 0 && (
            <p className="text-sm text-slate-700 mt-1.5">
              Nuevo stock:{' '}
              <strong className="tabular-nums">
                {formatCantidad(nuevoStock)} {insumo.unidad}
              </strong>
            </p>
          )}
        </div>

        <div>
          <label htmlFor="mov-motivo" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Motivo <span className="font-normal text-slate-400">(opcional)</span>
          </label>
          <textarea
            id="mov-motivo"
            rows={2}
            maxLength={300}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ej: compra a proveedor, merma por vencimiento, conteo físico"
            className={inputClass}
          />
        </div>
      </form>
    </Modal>
  );
}
