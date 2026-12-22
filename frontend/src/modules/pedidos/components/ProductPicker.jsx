import { useState } from 'react';
import { formatCLP } from '../../../shared/utils/formatters';

/**
 * Selector táctil de productos para la caja: botones grandes por categoría y
 * tarjetas de producto que agregan al carrito con un solo toque.
 * Recibe solo categorías activas y productos disponibles (el filtrado lo hace el padre).
 */
export function ProductPicker({ categorias, productos, cantidadEnCarrito, onAdd }) {
  const [categoriaSel, setCategoriaSel] = useState('todas');

  const visibles =
    categoriaSel === 'todas'
      ? productos
      : productos.filter((p) => String(p.categoria_id) === categoriaSel);

  const chipClass = (active) =>
    `shrink-0 px-5 py-3.5 rounded-xl text-base font-bold whitespace-nowrap transition-colors active:scale-[0.98] ${
      active
        ? 'bg-slate-900 text-white shadow-sm'
        : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
    }`;

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Categorías">
        <button
          type="button"
          role="tab"
          aria-selected={categoriaSel === 'todas'}
          onClick={() => setCategoriaSel('todas')}
          className={chipClass(categoriaSel === 'todas')}
        >
          Todos
        </button>
        {categorias.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={categoriaSel === String(c.id)}
            onClick={() => setCategoriaSel(String(c.id))}
            className={chipClass(categoriaSel === String(c.id))}
          >
            {c.nombre}
          </button>
        ))}
      </div>

      {visibles.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          No hay productos disponibles en esta categoría.
        </div>
      ) : (
        <ul className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-3 gap-3">
          {visibles.map((p) => {
            const enCarrito = cantidadEnCarrito(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onAdd(p)}
                  aria-label={`Agregar ${p.nombre}, ${formatCLP(p.precio)}`}
                  className={`relative w-full h-full min-h-[116px] text-left p-4 rounded-2xl border-2 bg-white shadow-sm transition active:scale-[0.97] hover:border-brand-500 flex flex-col justify-between gap-2 ${
                    enCarrito > 0 ? 'border-brand-600 bg-brand-50/40' : 'border-slate-200'
                  }`}
                >
                  {enCarrito > 0 && (
                    <span className="absolute -top-2.5 -right-2.5 min-w-[2rem] h-8 px-2 rounded-full bg-brand-600 text-white text-sm font-extrabold flex items-center justify-center shadow">
                      {enCarrito}
                    </span>
                  )}
                  <span className="font-bold text-slate-900 leading-snug">{p.nombre}</span>
                  <span className="text-lg font-extrabold text-brand-700">{formatCLP(p.precio)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
