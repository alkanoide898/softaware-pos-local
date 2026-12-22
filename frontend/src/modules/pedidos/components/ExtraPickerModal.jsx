import { useState } from 'react';
import { Modal } from '../../../shared/components/Modal';
import { formatCLP } from '../../../shared/utils/formatters';

/**
 * Modal sencillo para elegir extras de un producto en la caja.
 * Solo recibe extras disponibles; permite agregar sin extras.
 */
export function ExtraPickerModal({ producto, onConfirm, onClose }) {
  const extras = (producto?.extras ?? []).filter((e) => e.disponible);
  const [selectedIds, setSelectedIds] = useState([]);

  const toggle = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleConfirm = () => {
    const elegidos = extras.filter((e) => selectedIds.includes(e.id));
    onConfirm(elegidos.map((e) => ({ id: e.id, nombre: e.nombre, precio: e.precio })));
  };

  const totalExtras = extras
    .filter((e) => selectedIds.includes(e.id))
    .reduce((acc, e) => acc + e.precio, 0);

  return (
    <Modal
      title={`Extras para ${producto.nombre}`}
      onClose={onClose}
      footer={
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-touch btn-ghost">
            Cancelar
          </button>
          <button type="button" onClick={handleConfirm} className="btn-touch btn-primary">
            Agregar al pedido
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-semibold text-ink-500">
            Elige los extras que quieras agregar:
          </span>
          <span className="whitespace-nowrap font-extrabold text-ink-900">
            {formatCLP(producto.precio)}
          </span>
        </div>

        <ul className="space-y-2">
          {extras.map((extra) => {
            const checked = selectedIds.includes(extra.id);
            return (
              <li key={extra.id}>
                <label
                  className={`flex cursor-pointer select-none items-center gap-3 rounded-2xl border-2 px-4 py-3.5 transition-colors ${
                    checked
                      ? 'border-brand-500 bg-brand-50/70'
                      : 'border-brand-100 bg-white hover:border-brand-200 hover:bg-cream-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(extra.id)}
                    className="h-6 w-6 accent-brand-600"
                  />
                  <span className="flex-1 font-extrabold text-ink-900">{extra.nombre}</span>
                  <span className="whitespace-nowrap text-sm font-extrabold text-brand-700">
                    + {formatCLP(extra.precio)}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>

        {selectedIds.length > 0 && (
          <p className="text-right text-sm font-semibold text-ink-600">
            Extras seleccionados: <strong className="text-ink-900">{formatCLP(totalExtras)}</strong>
          </p>
        )}
      </div>
    </Modal>
  );
}
