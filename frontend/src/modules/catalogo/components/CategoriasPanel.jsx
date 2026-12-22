import { Plus, Pencil, Power } from 'lucide-react';

/** Listado de categorías con edición y activar/desactivar. Presentacional: la lógica vive en la página. */
export function CategoriasPanel({ categorias, productos, onCreate, onEdit, onToggleActiva }) {
  const contarProductos = (categoriaId) => productos.filter((p) => p.categoria_id === categoriaId).length;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Las categorías inactivas se ocultan de la toma de pedidos, pero no se borran: el historial
          de ventas se conserva.
        </p>
        <button type="button" onClick={onCreate} className="btn-touch bg-brand-600 hover:bg-brand-700 text-white">
          <Plus className="w-5 h-5" />
          Nueva categoría
        </button>
      </div>

      {categorias.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          Aún no hay categorías. Crea la primera para empezar a cargar productos.
        </div>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {categorias.map((c) => {
            const total = contarProductos(c.id);
            return (
              <li
                key={c.id}
                className={`bg-white rounded-2xl border shadow-sm p-4 flex items-center gap-4 ${
                  c.activa ? 'border-slate-200' : 'border-slate-200 opacity-70'
                }`}
              >
                <div className="w-10 h-10 shrink-0 rounded-xl bg-slate-100 text-slate-600 font-bold flex items-center justify-center">
                  {c.orden}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-900 truncate">{c.nombre}</div>
                  <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                    <span>
                      {total} {total === 1 ? 'producto' : 'productos'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        c.activa ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {c.activa ? 'Activa' : 'Inactiva'}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEdit(c)}
                    aria-label={`Editar ${c.nombre}`}
                    className="p-3 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100"
                  >
                    <Pencil className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleActiva(c)}
                    aria-label={c.activa ? `Desactivar ${c.nombre}` : `Activar ${c.nombre}`}
                    title={c.activa ? 'Desactivar' : 'Activar'}
                    className={`p-3 rounded-xl border ${
                      c.activa
                        ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                        : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    <Power className="w-5 h-5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
