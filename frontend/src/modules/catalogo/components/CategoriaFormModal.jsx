import { useState } from 'react';
import { Modal } from '../../../shared/components/Modal';
import { Alert } from '../../../shared/components/Alert';

/** Formulario (modal) para crear o editar una categoría. */
export function CategoriaFormModal({ categoria, onSave, onClose }) {
  const isEdit = Boolean(categoria);
  const [nombre, setNombre] = useState(categoria?.nombre ?? '');
  const [orden, setOrden] = useState(categoria ? String(categoria.orden) : '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (nombre.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.');
      return;
    }

    let ordenNumber;
    if (orden.trim() !== '') {
      ordenNumber = Number(orden);
      if (!Number.isInteger(ordenNumber) || ordenNumber < 0) {
        setError('El orden debe ser un número entero mayor o igual a 0.');
        return;
      }
    }

    setSaving(true);
    try {
      await onSave({ nombre: nombre.trim(), orden: ordenNumber });
    } catch (err) {
      setError(err.message || 'No se pudo guardar la categoría.');
      setSaving(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Editar categoría' : 'Nueva categoría'}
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
            form="categoria-form"
            disabled={saving}
            className="btn-touch bg-brand-600 hover:bg-brand-700 text-white"
          >
            {saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear categoría'}
          </button>
        </div>
      }
    >
      <form id="categoria-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && <Alert type="error">{error}</Alert>}

        <div>
          <label htmlFor="cat-nombre" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Nombre
          </label>
          <input
            id="cat-nombre"
            type="text"
            autoFocus
            maxLength={80}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej: Rolls Especiales"
            className="w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none"
          />
        </div>

        <div>
          <label htmlFor="cat-orden" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Orden de aparición
          </label>
          <input
            id="cat-orden"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
            placeholder="Vacío = al final"
            className="w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none"
          />
          <p className="text-xs text-slate-500 mt-1">Las categorías con número menor aparecen primero.</p>
        </div>
      </form>
    </Modal>
  );
}
