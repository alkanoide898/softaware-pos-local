import { useState } from 'react';
import { Heart } from 'lucide-react';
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
    `shrink-0 whitespace-nowrap rounded-2xl border-2 px-5 py-3.5 text-base font-extrabold transition-all active:scale-[0.97] ${
      active
        ? 'border-ink-900 bg-ink-900 text-cream-50 shadow-[0_10px_18px_-10px_rgba(31,18,24,0.65)]'
        : 'border-brand-100 bg-white text-ink-700 hover:border-brand-200 hover:bg-brand-50/70 hover:text-brand-700'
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
        <div className="rounded-3xl border-2 border-dashed border-brand-200 bg-white/70 p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blush text-brand-600">
            <Heart className="h-5 w-5" fill="currentColor" aria-hidden="true" />
          </div>
          <p className="font-extrabold text-ink-500">No hay productos disponibles en esta categoría.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-3">
          {visibles.map((p) => {
            const enCarrito = cantidadEnCarrito(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onAdd(p)}
                  aria-label={`Agregar ${p.nombre}, ${formatCLP(p.precio)}`}
                  className={`group relative flex h-full min-h-[124px] w-full flex-col justify-between gap-2 rounded-3xl border-2 bg-white p-4 text-left shadow-card transition-all duration-150 hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-soft active:scale-[0.97] ${
                    enCarrito > 0 ? 'border-brand-500 bg-brand-50/60 ring-4 ring-brand-100' : 'border-brand-100'
                  }`}
                >
                  {enCarrito > 0 ? (
                    <span className="absolute -right-2.5 -top-2.5 flex h-8 min-w-[2rem] items-center justify-center rounded-full bg-gradient-to-b from-brand-500 to-brand-600 px-2 text-sm font-extrabold text-white shadow-pop ring-2 ring-white">
                      {enCarrito}
                    </span>
                  ) : (
                    <Heart
                      className="absolute right-3.5 top-3.5 h-4 w-4 text-brand-200 opacity-0 transition-opacity group-hover:opacity-100"
                      fill="currentColor"
                      aria-hidden="true"
                    />
                  )}
                  <span className="pr-3 font-extrabold leading-snug text-ink-900">{p.nombre}</span>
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
