import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import * as insumosService from '../insumosService';
import { INSUMOS_ALERTAS_EVENT } from '../insumosService';
import { formatCantidad } from '../formatCantidad';
import { Alert } from '../../../shared/components/Alert';
import { StockAlertBanner } from '../components/StockAlertBanner';
import { InsumosPanel } from '../components/InsumosPanel';
import { InsumoFormModal } from '../components/InsumoFormModal';
import { MovimientoModal } from '../components/MovimientoModal';
import { HistorialModal } from '../components/HistorialModal';

/** Control de stock de insumos: alertas, altas/edición y movimientos. Solo admin. */
export function InsumosPage() {
  const [insumos, setInsumos] = useState([]);
  const [alertas, setAlertas] = useState({ insumos: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState('todos');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modales: { kind: 'insumo' | 'movimiento', item, tipoInicial }
  const [formModal, setFormModal] = useState(null);
  const [historial, setHistorial] = useState(null); // { insumo, movimientos, loading, error }

  const loadAll = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setErrorMsg('');
    try {
      const [lista, alertaData] = await Promise.all([
        insumosService.listInsumos(),
        insumosService.listAlertas(),
      ]);
      setInsumos(lista);
      setAlertas(alertaData);
      window.dispatchEvent(
        new CustomEvent(INSUMOS_ALERTAS_EVENT, { detail: { total: alertaData.total } })
      );
    } catch (err) {
      setErrorMsg(err.message || 'No se pudieron cargar los insumos.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const notifyOk = (msg) => {
    setErrorMsg('');
    setSuccessMsg(msg);
  };

  const visibles = useMemo(
    () => (filtro === 'bajo' ? insumos.filter((i) => i.stock_bajo) : insumos),
    [insumos, filtro]
  );

  const closeForm = () => setFormModal(null);

  // ---------- Crear / editar insumo ----------

  const handleSaveInsumo = async (data) => {
    const editing = formModal?.item;
    const saved = editing
      ? await insumosService.updateInsumo(editing.id, data)
      : await insumosService.createInsumo(data);
    closeForm();
    notifyOk(
      editing ? `Insumo "${saved.nombre}" actualizado.` : `Insumo "${saved.nombre}" creado.`
    );
    await loadAll({ silent: true });
  };

  // ---------- Movimientos ----------

  const handleSaveMovimiento = async (data) => {
    const insumo = formModal?.item;
    const { insumo: updated, movimiento } = await insumosService.registrarMovimiento(insumo.id, data);
    setInsumos((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    closeForm();
    if (data.tipo === 'ajuste') {
      notifyOk(
        `Ajuste de stock de "${updated.nombre}" registrado: ahora hay ${formatCantidad(updated.stock_actual)} ${updated.unidad}.`
      );
    } else {
      notifyOk(
        `${data.tipo === 'entrada' ? 'Entrada' : 'Salida'} de ${formatCantidad(movimiento.cantidad)} ${updated.unidad} registrada en "${updated.nombre}".`
      );
    }
    await loadAll({ silent: true });
  };

  // ---------- Historial ----------

  const cargarHistorial = async (insumo) => {
    setHistorial((prev) => ({
      insumo,
      movimientos: prev && prev.insumo.id === insumo.id ? prev.movimientos : [],
      loading: true,
      error: '',
    }));
    try {
      const movimientos = await insumosService.listMovimientos(insumo.id);
      setHistorial((prev) =>
        prev && prev.insumo.id === insumo.id ? { ...prev, movimientos, loading: false } : prev
      );
    } catch (err) {
      setHistorial((prev) =>
        prev && prev.insumo.id === insumo.id
          ? { ...prev, loading: false, error: err.message || 'No se pudo cargar el historial.' }
          : prev
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900 sm:text-3xl">Insumos</h1>
          <p className="text-sm font-semibold text-ink-500">
            Control de stock de ingredientes, entradas, salidas/mermas y alertas de nivel crítico.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadAll()}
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

      <StockAlertBanner alertas={alertas.insumos} total={alertas.total} />

      {loading && insumos.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 font-extrabold text-ink-500">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
          Cargando insumos...
        </div>
      ) : (
        <InsumosPanel
          insumos={visibles}
          totalInsumos={insumos.length}
          filtro={filtro}
          onFiltroChange={setFiltro}
          onCreate={() => setFormModal({ kind: 'insumo', item: null })}
          onCreateMovimiento={(insumo, tipoInicial) =>
            setFormModal({ kind: 'movimiento', item: insumo, tipoInicial })
          }
          onEdit={(insumo) => setFormModal({ kind: 'insumo', item: insumo })}
          onHistorial={cargarHistorial}
        />
      )}

      {formModal?.kind === 'insumo' && (
        <InsumoFormModal insumo={formModal.item} onSave={handleSaveInsumo} onClose={closeForm} />
      )}
      {formModal?.kind === 'movimiento' && (
        <MovimientoModal
          insumo={formModal.item}
          tipoInicial={formModal.tipoInicial}
          onSave={handleSaveMovimiento}
          onClose={closeForm}
        />
      )}
      {historial && (
        <HistorialModal
          insumo={historial.insumo}
          movimientos={historial.movimientos}
          loading={historial.loading}
          error={historial.error}
          onRefresh={() => cargarHistorial(historial.insumo)}
          onClose={() => setHistorial(null)}
        />
      )}
    </div>
  );
}
