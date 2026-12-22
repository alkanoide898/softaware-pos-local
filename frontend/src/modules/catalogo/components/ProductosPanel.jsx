import { useState } from 'react';
import { Plus, Pencil } from 'lucide-react';
import { formatCLP } from '../../../shared/utils/formatters';

/** Interruptor grande Disponible / Agotado: un solo toque, sin abrir el formulario. */
function DisponibilidadSwitch({ producto, busy, onToggle }) {
  const disponible = producto.disponible;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={disponible}
      aria-label={`${producto.nombre}: ${disponible ? 'disponible' : 'agotado'}. Tocar para cambiar`}
      disabled={busy}
      onClick={() => onToggle(producto)}
      className={`btn-touch flex-1 text-sm ${
        disponible
          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
          : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
      }`}
    >
      <span
        className={`inline-block w-3 h-3 rounded-full ${disponible ? 'bg-white' : 'bg-rose-500'}`}
        aria-hidden="true"
      />
      {busy ? 'Guardando...' : disponible ? 'Disponible' : 'Agotado'}
    </button>
  );
}

export function ProductosPanel({
  categorias,
  productos,
  busyIds,
  onCreate,
  onEdit,
  onToggleDisponible,
}) {
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');

  const visibles = productos.filter((p) => {
    if (filtroCategoria && String(p.categoria_id) !== filtroCategoria) return false;
    if (filtroEstado === 'disponibles' && !p.disponible) return false;
    if (filtroEstado === 'agotados' && p.disponible) return false;
    return true;
  });

  const selectClass =
    'px-4 py-3 text-sm font-medium rounded-xl border border-slate-300 bg-white focus:border-brand-600 outline-none';

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filtrar por categoría"
          value={filtroCategoria}
          onChange={(e) => setFiltroCategoria(e.target.value)}
          className={selectClass}
        >
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por estado"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
          className={selectClass}
        >
          <option value="todos">Todos los estados</option>
          <option value="disponibles">Solo disponibles</option>
          <option value="agotados">Solo agotados</option>
        </select>

        <button
          type="button"
          onClick={onCreate}
          disabled={categorias.length === 0}
          title={categorias.length === 0 ? 'Crea una categoría primero' : undefined}
          className="btn-touch bg-brand-600 hover:bg-brand-700 text-white sm:ml-auto"
        >
          <Plus className="w-5 h-5" />
          Nuevo producto
        </button>
      </div>

      {categorias.length === 0 && (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
          Para crear productos primero necesitas al menos una categoría.
        </p>
      )}

      {visibles.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          {productos.length === 0
            ? 'Aún no hay productos cargados.'
            : 'Ningún producto coincide con los filtros seleccionados.'}
        </div>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {visibles.map((p) => (
            <li
              key={p.id}
              className={`bg-white rounded-2xl border shadow-sm p-4 flex flex-col gap-3 ${
                p.disponible ? 'border-slate-200' : 'border-rose-200 bg-rose-50/30'
              }`}
            >
              <div className="flex-1">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  {p.categoria_nombre}
                </div>
                <div className="font-bold text-slate-900 leading-snug mt-0.5">{p.nombre}</div>
                {p.descripcion && (
                  <p className="text-sm text-slate-600 mt-1 line-clamp-2">{p.descripcion}</p>
                )}
                <div className="text-xl font-extrabold text-slate-900 mt-2">{formatCLP(p.precio)}</div>
              </div>

              <div className="flex gap-2">
                <DisponibilidadSwitch
                  producto={p}
                  busy={busyIds.has(p.id)}
                  onToggle={onToggleDisponible}
                />
                <button
                  type="button"
                  onClick={() => onEdit(p)}
                  aria-label={`Editar ${p.nombre}`}
                  className="btn-touch bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 px-4"
                >
                  <Pencil className="w-5 h-5" />
                  <span className="hidden sm:inline">Editar</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
