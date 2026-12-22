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
        <p className="text-sm font-semibold text-ink-500">
          Pedidos de hoy ({pedidos.length}). Se actualiza solo cada {POLL_MS / 1000} segundos.
        </p>
        <button
          type="button"
          onClick={() => load()}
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

      {pedidos.length === 0 && !loading ? (
        <div className="rounded-[2rem] border-2 border-dashed border-brand-200 bg-white/70 p-10 text-center font-extrabold text-ink-500">
          Todavía no hay pedidos hoy.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {pedidos.map((p) => {
            const busy = busyIds.has(p.id);
            const cancelado = p.estado === 'cancelado';
            const puedeCancelar = p.estado === 'pendiente' || p.estado === 'en_preparacion';
            return (
              <li
                key={p.id}
                className={`animate-pop-in space-y-3 rounded-3xl border-2 bg-white p-4 shadow-card ${
                  cancelado ? 'border-brand-50 opacity-70' : 'border-brand-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-2xl font-bold text-ink-900">
                        #{p.numero_orden}
                      </span>
                      <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${ESTADO_BADGE[p.estado]}`}>
                        {ESTADO_LABELS[p.estado]}
                      </span>
                      <span className="text-xs font-bold text-ink-500">
                        {TIPO_ENTREGA_LABELS[p.tipo_entrega]} · {formatHoraCL(p.creado_en)}
                      </span>
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-ink-600">
                      {p.cliente_nombre}
                      {p.cliente_telefono ? ` · ${p.cliente_telefono}` : ''}
                    </div>
                    {p.tipo_entrega === 'delivery' && p.direccion_entrega && (
                      <div className="text-sm font-semibold text-ink-600">📍 {p.direccion_entrega}</div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-extrabold tabular-nums text-ink-900">
                      {formatCLP(p.total)}
                    </div>
                    <div
                      className={`text-xs font-bold ${p.pagado ? 'text-emerald-700' : 'text-amber-700'}`}
                    >
                      {p.pagado ? 'Pagado' : 'Pago pendiente'}
                    </div>
                    {p.monto_pagado != null && p.vuelto != null && (
                      <div className="text-xs font-semibold text-ink-500 tabular-nums">
                        Pagó {formatCLP(p.monto_pagado)} · Vuelto {formatCLP(p.vuelto)}
                      </div>
                    )}
                  </div>
                </div>

                <ul className="space-y-1 text-sm font-medium text-ink-700">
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
                  <div className="rounded-xl border-2 border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">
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
                      className="rounded-2xl border-2 border-brand-100 bg-white px-3 py-3 text-sm font-extrabold text-ink-700 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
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
                          ? 'btn-ghost'
                          : 'bg-gradient-to-b from-emerald-500 to-emerald-600 text-white shadow-[0_12px_22px_-12px_rgba(5,150,105,0.7)] hover:from-emerald-600 hover:to-emerald-700'
                      }`}
                    >
                      <Wallet className="h-4 w-4" aria-hidden="true" />
                      {p.pagado ? 'Quitar pago' : 'Marcar pagado'}
                    </button>

                    {p.estado === 'listo' && (
                      <button
                        type="button"
                        onClick={() => entregar(p)}
                        disabled={busy}
                        className="btn-touch bg-ink-900 text-sm text-white hover:bg-ink-800"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Marcar entregado
                      </button>
                    )}

                    {puedeCancelar && (
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(p)}
                        disabled={busy}
                        className="btn-touch border-2 border-rose-200 bg-white text-sm text-rose-700 hover:bg-rose-50 sm:ml-auto"
                      >
                        <Ban className="h-4 w-4" aria-hidden="true" />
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
