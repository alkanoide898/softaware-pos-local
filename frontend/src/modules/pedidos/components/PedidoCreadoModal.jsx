import { CheckCircle2 } from 'lucide-react';
import { Modal } from '../../../shared/components/Modal';
import { formatCLP } from '../../../shared/utils/formatters';
import { TIPO_ENTREGA_LABELS, METODO_PAGO_LABELS } from '../pedidosConstants';

/** Confirmación grande con el número de orden generado por el servidor. */
export function PedidoCreadoModal({ pedido, onClose }) {
  return (
    <Modal
      title="Pedido registrado"
      onClose={onClose}
      footer={
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="btn-touch btn-primary w-full py-4 text-lg"
        >
          Nuevo pedido
        </button>
      }
    >
      <div className="py-2 text-center">
        <div className="mx-auto mb-1 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
          <CheckCircle2 className="h-9 w-9 text-emerald-600" aria-hidden="true" />
        </div>
        <div className="mt-2 text-xs font-extrabold uppercase tracking-wider text-ink-500">
          Número de orden
        </div>
        <div className="my-2 font-display text-7xl font-bold leading-none text-ink-900">
          #{pedido.numero_orden}
        </div>
        <div className="text-3xl font-extrabold text-brand-700">{formatCLP(pedido.total)}</div>
        <div className="mt-3 text-sm font-semibold text-ink-600">
          {TIPO_ENTREGA_LABELS[pedido.tipo_entrega]} · {METODO_PAGO_LABELS[pedido.metodo_pago]} ·{' '}
          <strong className={pedido.pagado ? 'text-emerald-700' : 'text-amber-700'}>
            {pedido.pagado ? 'Pagado' : 'Pago pendiente'}
          </strong>
        </div>
        <div className="mt-1 text-sm font-medium text-ink-500">{pedido.cliente_nombre}</div>
      </div>
    </Modal>
  );
}
