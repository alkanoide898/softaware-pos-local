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
        <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-touch bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="btn-touch bg-brand-600 hover:bg-brand-700 text-white"
          >
            Agregar al pedido
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm text-slate-600">Elige los extras que quieras agregar:</span>
          <span className="font-bold text-slate-900 whitespace-nowrap">{formatCLP(producto.precio)}</span>
        </div>

        <ul className="space-y-2">
          {extras.map((extra) => {
            const checked = selectedIds.includes(extra.id);
            return (
              <li key={extra.id}>
                <label
                  className={`flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 cursor-pointer select-none transition-colors ${
                    checked
                      ? 'border-brand-500 bg-brand-50/60'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(extra.id)}
                    className="w-6 h-6 accent-brand-600"
                  />
                  <span className="flex-1 font-semibold text-slate-900">{extra.nombre}</span>
                  <span className="text-sm font-bold text-brand-700 whitespace-nowrap">
                    + {formatCLP(extra.precio)}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>

        {selectedIds.length > 0 && (
          <p className="text-sm text-slate-600 text-right">
            Extras seleccionados: <strong>{formatCLP(totalExtras)}</strong>
          </p>
        )}
      </div>
    </Modal>
  );
}
