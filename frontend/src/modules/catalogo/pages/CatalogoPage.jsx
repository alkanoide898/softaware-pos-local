import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import * as catalogoService from '../catalogoService';
import { Alert } from '../../../shared/components/Alert';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog';
import { CategoriasPanel } from '../components/CategoriasPanel';
import { ProductosPanel } from '../components/ProductosPanel';
import { ExtrasPanel } from '../components/ExtrasPanel';
import { CategoriaFormModal } from '../components/CategoriaFormModal';
import { ProductoFormModal } from '../components/ProductoFormModal';
import { ExtraFormModal } from '../components/ExtraFormModal';

const TABS = [
  { id: 'productos', label: 'Productos' },
  { id: 'categorias', label: 'Categorías' },
  { id: 'extras', label: 'Extras' },
];

export function CatalogoPage() {
  const [tab, setTab] = useState('productos');
  const [categorias, setCategorias] = useState([]);
  const [productos, setProductos] = useState([]);
  const [extras, setExtras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [busyIds, setBusyIds] = useState(() => new Set());

  // Modales: { kind: 'categoria' | 'producto' | 'extra', item: objeto | null }
  const [formModal, setFormModal] = useState(null);
  const [confirmCategoria, setConfirmCategoria] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [cats, prods, exts] = await Promise.all([
        catalogoService.listCategorias(),
        catalogoService.listProductos(),
        catalogoService.listExtras(),
      ]);
      setCategorias(cats);
      setProductos(prods);
      setExtras(exts);
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo cargar el catálogo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const closeForm = () => setFormModal(null);

  const notifyOk = (msg) => {
    setErrorMsg('');
    setSuccessMsg(msg);
  };

  // ---------- Categorías ----------

  const handleSaveCategoria = async (data) => {
    const editing = formModal?.item;
    // Si falla, el error lo muestra el propio formulario (lanza hacia el modal)
    const saved = editing
      ? await catalogoService.updateCategoria(editing.id, data)
      : await catalogoService.createCategoria(data);
    closeForm();
    notifyOk(editing ? `Categoría "${saved.nombre}" actualizada.` : `Categoría "${saved.nombre}" creada.`);
    // Recargar todo: el nombre de la categoría se refleja también en los productos
    await loadAll();
  };

  const applyCategoriaActiva = async (categoria, activa) => {
    try {
      const updated = await catalogoService.setCategoriaActiva(categoria.id, activa);
      setCategorias((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      notifyOk(`Categoría "${updated.nombre}" ${updated.activa ? 'activada' : 'desactivada'}.`);
    } catch (err) {
      setSuccessMsg('');
      setErrorMsg(err.message || 'No se pudo cambiar el estado de la categoría.');
    }
  };

  const handleToggleCategoria = (categoria) => {
    if (categoria.activa) {
      setConfirmCategoria(categoria); // Desactivar afecta la toma de pedidos: pedir confirmación
    } else {
      applyCategoriaActiva(categoria, true);
    }
  };

  const handleConfirmDesactivar = async () => {
    setConfirmBusy(true);
    await applyCategoriaActiva(confirmCategoria, false);
    setConfirmBusy(false);
    setConfirmCategoria(null);
  };

  // ---------- Productos ----------

  const handleSaveProducto = async (data) => {
    const editing = formModal?.item;
    const saved = editing
      ? await catalogoService.updateProducto(editing.id, data)
      : await catalogoService.createProducto(data);
    setProductos((prev) =>
      editing ? prev.map((p) => (p.id === saved.id ? saved : p)) : [...prev, saved]
    );
    closeForm();
    notifyOk(editing ? `Producto "${saved.nombre}" actualizado.` : `Producto "${saved.nombre}" creado.`);
  };

  const handleToggleDisponible = async (producto) => {
    setBusyIds((prev) => new Set(prev).add(producto.id));
    try {
      const updated = await catalogoService.setProductoDisponibilidad(producto.id, !producto.disponible);
      setProductos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      notifyOk(`"${updated.nombre}" ahora está ${updated.disponible ? 'disponible' : 'agotado'}.`);
    } catch (err) {
      setSuccessMsg('');
      setErrorMsg(err.message || 'No se pudo cambiar la disponibilidad del producto.');
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(producto.id);
        return next;
      });
    }
  };

  // ---------- Extras ----------

  const handleSaveExtra = async (data) => {
    const editing = formModal?.item;
    const saved = editing
      ? await catalogoService.updateExtra(editing.id, data)
      : await catalogoService.createExtra(data);
    closeForm();
    notifyOk(editing ? `Extra "${saved.nombre}" actualizado.` : `Extra "${saved.nombre}" creado.`);
    // Recargar todo: los productos muestran los extras con su nombre y precio actualizados
    await loadAll();
  };

  const handleToggleExtraDisponible = async (extra) => {
    setBusyIds((prev) => new Set(prev).add(extra.id));
    try {
      const updated = await catalogoService.setExtraDisponibilidad(extra.id, !extra.disponible);
      setExtras((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      notifyOk(`Extra "${updated.nombre}" ahora está ${updated.disponible ? 'disponible' : 'agotado'}.`);
    } catch (err) {
      setSuccessMsg('');
      setErrorMsg(err.message || 'No se pudo cambiar la disponibilidad del extra.');
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(extra.id);
        return next;
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900 sm:text-3xl">Catálogo</h1>
          <p className="text-sm font-semibold text-ink-500">Categorías, productos, extras, precios y disponibilidad del menú.</p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="btn-touch btn-ghost"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Actualizar
        </button>
      </div>

      {errorMsg && (
        <Alert type="error" onClose={() => setErrorMsg('')}>
          {errorMsg}
        </Alert>
      )}
      {successMsg && (
        <Alert type="success" onClose={() => setSuccessMsg('')}>
          {successMsg}
        </Alert>
      )}

      <div role="tablist" aria-label="Secciones del catálogo" className="inline-flex rounded-2xl border-2 border-brand-100 bg-white p-1.5 shadow-card">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-6 py-2.5 text-sm font-extrabold transition-all duration-150 ${
              tab === t.id
                ? 'bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-[0_10px_18px_-10px_rgba(225,29,63,0.8)]'
                : 'text-ink-600 hover:bg-brand-50 hover:text-brand-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && categorias.length === 0 && productos.length === 0 && extras.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 font-extrabold text-ink-500">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
          Cargando catálogo...
        </div>
      ) : tab === 'productos' ? (
        <ProductosPanel
          categorias={categorias}
          productos={productos}
          busyIds={busyIds}
          onCreate={() => setFormModal({ kind: 'producto', item: null })}
          onEdit={(p) => setFormModal({ kind: 'producto', item: p })}
          onToggleDisponible={handleToggleDisponible}
        />
      ) : tab === 'categorias' ? (
        <CategoriasPanel
          categorias={categorias}
          productos={productos}
          onCreate={() => setFormModal({ kind: 'categoria', item: null })}
          onEdit={(c) => setFormModal({ kind: 'categoria', item: c })}
          onToggleActiva={handleToggleCategoria}
        />
      ) : (
        <ExtrasPanel
          extras={extras}
          busyIds={busyIds}
          onCreate={() => setFormModal({ kind: 'extra', item: null })}
          onEdit={(e) => setFormModal({ kind: 'extra', item: e })}
          onToggleDisponible={handleToggleExtraDisponible}
        />
      )}

      {formModal?.kind === 'categoria' && (
        <CategoriaFormModal categoria={formModal.item} onSave={handleSaveCategoria} onClose={closeForm} />
      )}
      {formModal?.kind === 'producto' && (
        <ProductoFormModal
          producto={formModal.item}
          categorias={categorias}
          extras={extras}
          onSave={handleSaveProducto}
          onClose={closeForm}
        />
      )}
      {formModal?.kind === 'extra' && (
        <ExtraFormModal extra={formModal.item} onSave={handleSaveExtra} onClose={closeForm} />
      )}

      {confirmCategoria && (
        <ConfirmDialog
          title="Desactivar categoría"
          message={`¿Desactivar "${confirmCategoria.nombre}"? Dejará de mostrarse al tomar pedidos. Los productos y las ventas anteriores no se borran y puedes reactivarla cuando quieras.`}
          confirmLabel="Sí, desactivar"
          danger
          busy={confirmBusy}
          onConfirm={handleConfirmDesactivar}
          onCancel={() => setConfirmCategoria(null)}
        />
      )}
    </div>
  );
}
