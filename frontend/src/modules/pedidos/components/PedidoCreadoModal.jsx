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
          className="btn-touch w-full py-4 text-lg bg-brand-600 hover:bg-brand-700 text-white"
        >
          Nuevo pedido
        </button>
      }
    >
      <div className="text-center py-2">
        <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-600" />
        <div className="mt-2 text-sm font-semibold text-slate-500 uppercase tracking-wide">Número de orden</div>
        <div className="text-7xl font-black text-slate-900 leading-none my-2">#{pedido.numero_orden}</div>
        <div className="text-3xl font-extrabold text-brand-700">{formatCLP(pedido.total)}</div>
        <div className="mt-3 text-slate-600 text-sm">
          {TIPO_ENTREGA_LABELS[pedido.tipo_entrega]} · {METODO_PAGO_LABELS[pedido.metodo_pago]} ·{' '}
          <strong className={pedido.pagado ? 'text-emerald-700' : 'text-amber-700'}>
            {pedido.pagado ? 'Pagado' : 'Pago pendiente'}
          </strong>
        </div>
        <div className="mt-1 text-slate-500 text-sm">{pedido.cliente_nombre}</div>
      </div>
    </Modal>
  );
}
