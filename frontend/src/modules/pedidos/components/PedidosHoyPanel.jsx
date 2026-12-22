import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, CheckCircle2, Ban, Wallet } from 'lucide-react';
import * as pedidosService from '../pedidosService';
import { Alert } from '../../../shared/components/Alert';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog';
import { formatCLP, formatHoraCL } from '../../../shared/utils/formatters';
import {
  ESTADO_LABELS,
  ESTADO_BADGE,
  TIPO_ENTREGA_LABELS,
  METODO_PAGO_OPTIONS,
  fechaHoyISO,
} from '../pedidosConstants';

const POLL_MS = 15000;

/** Pedidos del día para caja: cobrar, cambiar método de pago, entregar o cancelar. */
export function PedidosHoyPanel() {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [confirmCancel, setConfirmCancel] = useState(null);
  const [cancelBusy, setCancelBusy] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const lista = await pedidosService.listPedidos({ fecha: fechaHoyISO() });
      setPedidos(lista);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err.message || 'No se pudieron cargar los pedidos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => load({ silent: true }), POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const replacePedido = (updated) =>
    setPedidos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

  const runAction = async (pedido, action, okMessage) => {
    setBusyIds((prev) => new Set(prev).add(pedido.id));
    try {
      const updated = await action();
      replacePedido(updated);
      setErrorMsg('');
      setSuccessMsg(okMessage(updated));
    } catch (err) {
      setSuccessMsg('');
      setErrorMsg(err.message || 'No se pudo completar la acción.');
      load({ silent: true }); // por si otra pantalla cambió el pedido
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(pedido.id);
        return next;
      });
    }
  };

  const togglePagado = (p) =>
    runAction(
      p,
      () => pedidosService.actualizarPago(p.id, { pagado: !p.pagado }),
      (u) => `Pedido #${u.numero_orden} marcado como ${u.pagado ? 'pagado' : 'pago pendiente'}.`
    );

  const changeMetodo = (p, metodo) =>
    runAction(
      p,
      () => pedidosService.actualizarPago(p.id, { metodo_pago: metodo }),
      (u) => `Pedido #${u.numero_orden}: método de pago actualizado.`
    );

  const entregar = (p) =>
    runAction(
      p,
      () => pedidosService.cambiarEstado(p.id, 'entregado'),
      (u) => `Pedido #${u.numero_orden} entregado.`
    );

  const handleConfirmCancel = async () => {
    setCancelBusy(true);
    await runAction(
      confirmCancel,
      () => pedidosService.cambiarEstado(confirmCancel.id, 'cancelado'),
      (u) => `Pedido #${u.numero_orden} cancelado.`
    );
    setCancelBusy(false);
    setConfirmCancel(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Pedidos de hoy ({pedidos.length}). Se actualiza solo cada {POLL_MS / 1000} segundos.
        </p>
        <button
          type="button"
          onClick={() => load()}
          disabled={loading}
          className="btn-touch bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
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

      {pedidos.length === 0 && !loading ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          Todavía no hay pedidos hoy.
        </div>
      ) : (
        <ul className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {pedidos.map((p) => {
            const busy = busyIds.has(p.id);
            const cancelado = p.estado === 'cancelado';
            const puedeCancelar = p.estado === 'pendiente' || p.estado === 'en_preparacion';
            return (
              <li
                key={p.id}
                className={`bg-white rounded-2xl border shadow-sm p-4 space-y-3 ${
                  cancelado ? 'border-slate-200 opacity-70' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-2xl font-black text-slate-900">#{p.numero_orden}</span>
                      <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${ESTADO_BADGE[p.estado]}`}>
                        {ESTADO_LABELS[p.estado]}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {TIPO_ENTREGA_LABELS[p.tipo_entrega]} · {formatHoraCL(p.creado_en)}
                      </span>
                    </div>
                    <div className="text-sm text-slate-600 mt-0.5">
                      {p.cliente_nombre}
                      {p.cliente_telefono ? ` · ${p.cliente_telefono}` : ''}
                    </div>
                    {p.tipo_entrega === 'delivery' && p.direccion_entrega && (
                      <div className="text-sm text-slate-600">📍 {p.direccion_entrega}</div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-extrabold text-slate-900 tabular-nums">{formatCLP(p.total)}</div>
                    <div
                      className={`text-xs font-bold ${p.pagado ? 'text-emerald-700' : 'text-amber-700'}`}
                    >
                      {p.pagado ? 'Pagado' : 'Pago pendiente'}
                    </div>
                    {p.monto_pagado != null && p.vuelto != null && (
                      <div className="text-xs text-slate-600 tabular-nums">
                        Pagó {formatCLP(p.monto_pagado)} · Vuelto {formatCLP(p.vuelto)}
                      </div>
                    )}
                  </div>
                </div>

                <ul className="text-sm text-slate-700 space-y-1">
                  {p.items.map((i) => (
                    <li key={i.id}>
                      <div>
                        <strong>{i.cantidad}×</strong> {i.producto_nombre}
                      </div>
                      {i.extras?.length > 0 && (
                        <ul className="ml-5 mt-0.5 space-y-0.5">
                          {i.extras.map((e) => (
                            <li key={e.id} className="text-xs font-semibold text-amber-800">
                              + {e.nombre_extra}
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
                {p.notas && (
                  <div className="text-sm bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-amber-900">
                    Nota: {p.notas}
                  </div>
                )}

                {!cancelado && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <select
                      aria-label={`Método de pago del pedido ${p.numero_orden}`}
                      value={p.metodo_pago}
                      disabled={busy}
                      onChange={(e) => changeMetodo(p, e.target.value)}
                      className="px-3 py-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                    >
                      {METODO_PAGO_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => togglePagado(p)}
                      disabled={busy}
                      className={`btn-touch text-sm ${
                        p.pagado
                          ? 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      <Wallet className="w-4 h-4" />
                      {p.pagado ? 'Quitar pago' : 'Marcar pagado'}
                    </button>

                    {p.estado === 'listo' && (
                      <button
                        type="button"
                        onClick={() => entregar(p)}
                        disabled={busy}
                        className="btn-touch text-sm bg-slate-900 hover:bg-slate-800 text-white"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Marcar entregado
                      </button>
                    )}

                    {puedeCancelar && (
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(p)}
                        disabled={busy}
                        className="btn-touch text-sm bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 sm:ml-auto"
                      >
                        <Ban className="w-4 h-4" />
                        Cancelar
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {confirmCancel && (
        <ConfirmDialog
          title="Cancelar pedido"
          message={`¿Cancelar el pedido #${confirmCancel.numero_orden} de ${confirmCancel.cliente_nombre}? Esta acción no se puede deshacer.`}
          confirmLabel="Sí, cancelar pedido"
          cancelLabel="No, volver"
          danger
          busy={cancelBusy}
          onConfirm={handleConfirmCancel}
          onCancel={() => setConfirmCancel(null)}
        />
      )}
    </div>
  );
}
