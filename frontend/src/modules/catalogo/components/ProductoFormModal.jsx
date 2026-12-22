import { useState } from 'react';
import { Modal } from '../../../shared/components/Modal';
import { Alert } from '../../../shared/components/Alert';
import { formatCLP } from '../../../shared/utils/formatters';

/** Formulario (modal) para crear o editar un producto. El precio es CLP entero. */
export function ProductoFormModal({ producto, categorias, extras = [], defaultCategoriaId, onSave, onClose }) {
  const isEdit = Boolean(producto);
  const [categoriaId, setCategoriaId] = useState(
    String(producto?.categoria_id ?? defaultCategoriaId ?? categorias[0]?.id ?? '')
  );
  const [nombre, setNombre] = useState(producto?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(producto?.descripcion ?? '');
  const [precio, setPrecio] = useState(producto ? String(producto.precio) : '');
  const [extraIds, setExtraIds] = useState(() => (producto?.extra_ids ?? []).map(Number));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const precioNumber = precio.trim() === '' ? null : Number(precio);
  const precioValido = precioNumber !== null && Number.isInteger(precioNumber) && precioNumber >= 0;

  const toggleExtra = (id) => {
    setExtraIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!categoriaId) {
      setError('Selecciona una categoría. Si no hay ninguna, crea una primero.');
      return;
    }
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
      await onSave({
        categoria_id: Number(categoriaId),
        nombre: nombre.trim(),
        descripcion: descripcion.trim(),
        precio: precioNumber,
        extra_ids: extraIds,
      });
    } catch (err) {
      setError(err.message || 'No se pudo guardar el producto.');
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none';

  return (
    <Modal
      title={isEdit ? 'Editar producto' : 'Nuevo producto'}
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
            form="producto-form"
            disabled={saving}
            className="btn-touch bg-brand-600 hover:bg-brand-700 text-white"
          >
            {saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear producto'}
          </button>
        </div>
      }
    >
      <form id="producto-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && <Alert type="error">{error}</Alert>}

        <div>
          <label htmlFor="prod-categoria" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Categoría
          </label>
          <select
            id="prod-categoria"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            className={`${inputClass} bg-white`}
          >
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
                {c.activa ? '' : ' (inactiva)'}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="prod-nombre" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Nombre
          </label>
          <input
            id="prod-nombre"
            type="text"
            autoFocus
            maxLength={80}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej: Acevichado Roll (10 cortes)"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="prod-descripcion" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Descripción <span className="font-normal text-slate-400">(opcional)</span>
          </label>
          <textarea
            id="prod-descripcion"
            rows={3}
            maxLength={300}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Ingredientes o detalles para el cliente"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="prod-precio" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Precio (CLP)
          </label>
          <input
            id="prod-precio"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            placeholder="Ej: 6990"
            className={inputClass}
          />
          {precioValido && (
            <p className="text-sm text-slate-600 mt-1">
              Se mostrará como <strong>{formatCLP(precioNumber)}</strong>
            </p>
          )}
        </div>

        <fieldset>
          <legend className="block text-sm font-semibold text-slate-700 mb-1.5">
            Extras permitidos <span className="font-normal text-slate-400">(opcional)</span>
          </legend>
          {extras.length === 0 ? (
            <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
              No hay extras creados. Puedes crearlos en la pestaña “Extras”.
            </p>
          ) : (
            <ul className="space-y-2">
              {extras.map((extra) => {
                const checked = extraIds.includes(extra.id);
                return (
                  <li key={extra.id}>
                    <label
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 cursor-pointer select-none transition-colors ${
                        checked
                          ? 'border-brand-500 bg-brand-50/60'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleExtra(extra.id)}
                        className="w-5 h-5 accent-brand-600"
                      />
                      <span className="flex-1 font-semibold text-slate-800">{extra.nombre}</span>
                      {!extra.disponible && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
                          Agotado
                        </span>
                      )}
                      <span className="text-sm font-bold text-slate-600 whitespace-nowrap">
                        + {formatCLP(extra.precio)}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="text-xs text-slate-500 mt-1.5">
            Solo los extras marcados se ofrecerán al cliente al vender este producto.
          </p>
        </fieldset>
      </form>
    </Modal>
  );
}
