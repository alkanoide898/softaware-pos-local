import { useState } from 'react';
import { Modal } from '../../../shared/components/Modal';
import { Alert } from '../../../shared/components/Alert';
import { formatCLP } from '../../../shared/utils/formatters';

/** Formulario (modal) para crear o editar un ingrediente extra. El precio es CLP entero. */
export function ExtraFormModal({ extra, onSave, onClose }) {
  const isEdit = Boolean(extra);
  const [nombre, setNombre] = useState(extra?.nombre ?? '');
  const [precio, setPrecio] = useState(extra ? String(extra.precio) : '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const precioNumber = precio.trim() === '' ? null : Number(precio);
  const precioValido = precioNumber !== null && Number.isInteger(precioNumber) && precioNumber >= 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (nombre.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    if (!precioValido) {
      setError('El precio debe ser un número entero mayor o igual a 0 (sin decimales ni puntos).');
      return;
    }

    setSaving(true);
    try {
      await onSave({ nombre: nombre.trim(), precio: precioNumber });
    } catch (err) {
      setError(err.message || 'No se pudo guardar el extra.');
      setSaving(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Editar extra' : 'Nuevo extra'}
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
            form="extra-form"
            disabled={saving}
            className="btn-touch bg-brand-600 hover:bg-brand-700 text-white"
          >
            {saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear extra'}
          </button>
        </div>
      }
    >
      <form id="extra-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && <Alert type="error">{error}</Alert>}

        <div>
          <label htmlFor="extra-nombre" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Nombre
          </label>
          <input
            id="extra-nombre"
            type="text"
            autoFocus
            maxLength={80}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej: Palta extra"
            className="w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none"
          />
        </div>

        <div>
          <label htmlFor="extra-precio" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Precio adicional (CLP)
          </label>
          <input
            id="extra-precio"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            placeholder="Ej: 1000"
            className="w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none"
          />
          {precioValido && (
            <p className="text-sm text-slate-600 mt-1">
              Se sumará <strong>{formatCLP(precioNumber)}</strong> al producto.
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}
