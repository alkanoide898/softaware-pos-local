import { useState } from 'react';
import { Modal } from '../../../shared/components/Modal';
import { Alert } from '../../../shared/components/Alert';

const UNIDADES = ['kg', 'g', 'L', 'ml', 'unid'];

/** Formulario (modal) para crear o editar un insumo. Los stocks son números >= 0. */
export function InsumoFormModal({ insumo, onSave, onClose }) {
  const isEdit = Boolean(insumo);
  const [nombre, setNombre] = useState(insumo?.nombre ?? '');
  const [unidad, setUnidad] = useState(insumo?.unidad ?? 'unid');
  const [stockActual, setStockActual] = useState(insumo ? String(insumo.stock_actual) : '');
  const [stockMinimo, setStockMinimo] = useState(insumo ? String(insumo.stock_minimo) : '');
  const [activo, setActivo] = useState(insumo ? Boolean(insumo.activo) : true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const parseNumero = (value) => (value.trim() === '' ? null : Number(value));
  const stockMinimoNum = parseNumero(stockMinimo);
  const stockMinimoValido =
    stockMinimoNum !== null && Number.isFinite(stockMinimoNum) && stockMinimoNum >= 0;

  const stockActualNum = parseNumero(stockActual);
  const stockActualValido =
    isEdit ||
    (stockActualNum !== null && Number.isFinite(stockActualNum) && stockActualNum >= 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (nombre.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    if (!UNIDADES.includes(unidad)) {
      setError('Selecciona una unidad válida.');
      return;
    }
    if (!isEdit && !stockActualValido) {
      setError('El stock actual debe ser un número mayor o igual a 0.');
      return;
    }
    if (!stockMinimoValido) {
      setError('El stock mínimo debe ser un número mayor o igual a 0.');
      return;
    }

    setSaving(true);
    try {
      const data = {
        nombre: nombre.trim(),
        unidad,
        stock_minimo: stockMinimoNum,
        activo,
      };
      if (!isEdit) data.stock_actual = stockActualNum;
      await onSave(data);
    } catch (err) {
      setError(err.message || 'No se pudo guardar el insumo.');
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none';

  return (
    <Modal
      title={isEdit ? 'Editar insumo' : 'Nuevo insumo'}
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
            form="insumo-form"
            disabled={saving}
            className="btn-touch bg-brand-600 hover:bg-brand-700 text-white"
          >
            {saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear insumo'}
          </button>
        </div>
      }
    >
      <form id="insumo-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && <Alert type="error">{error}</Alert>}

        <div>
          <label htmlFor="insumo-nombre" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Nombre
          </label>
          <input
            id="insumo-nombre"
            type="text"
            autoFocus
            maxLength={80}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej: Arroz para sushi"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="insumo-unidad" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Unidad de medida
          </label>
          <select
            id="insumo-unidad"
            value={unidad}
            onChange={(e) => setUnidad(e.target.value)}
            className={`${inputClass} bg-white`}
          >
            {UNIDADES.map((u) => (
              <option key={u} value={u}>
                {u === 'unid' ? 'unid (unidades)' : u === 'L' ? 'L (litros)' : u === 'ml' ? 'ml (mililitros)' : u === 'kg' ? 'kg (kilogramos)' : 'g (gramos)'}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="insumo-stock-actual" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Stock actual
            </label>
            <input
              id="insumo-stock-actual"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              disabled={isEdit}
              value={stockActual}
              onChange={(e) => setStockActual(e.target.value)}
              placeholder="0"
              className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-500`}
            />
            {isEdit && (
              <p className="text-xs text-slate-500 mt-1">
                El stock se modifica solo con entradas, salidas o ajustes.
              </p>
            )}
          </div>
          <div>
            <label htmlFor="insumo-stock-minimo" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Stock mínimo
            </label>
            <input
              id="insumo-stock-minimo"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={stockMinimo}
              onChange={(e) => setStockMinimo(e.target.value)}
              placeholder="0"
              className={inputClass}
            />
            <p className="text-xs text-slate-500 mt-1">Alerta cuando el stock esté en este nivel o menos.</p>
          </div>
        </div>

        {isEdit && (
          <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={activo}
              onChange={(e) => setActivo(e.target.checked)}
              className="w-6 h-6 accent-brand-600"
            />
            <div>
              <div className="font-semibold text-slate-800">Insumo activo</div>
              <div className="text-xs text-slate-500">
                Los insumos inactivos no se incluyen en las alertas ni admiten movimientos.
              </div>
            </div>
          </label>
        )}
      </form>
    </Modal>
  );
}
