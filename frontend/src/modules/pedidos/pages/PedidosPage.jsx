import { useState } from 'react';
import { PosVenta } from '../components/PosVenta';
import { PedidosHoyPanel } from '../components/PedidosHoyPanel';

const TABS = [
  { id: 'venta', label: 'Nueva venta' },
  { id: 'hoy', label: 'Pedidos de hoy' },
];

/** Caja / POS (/pedidos): toma de pedidos y gestión de pedidos del día. */
export function PedidosPage() {
  const [tab, setTab] = useState('venta');

  return (
    <div className="space-y-4">
      <div role="tablist" className="inline-flex p-1 bg-slate-200 rounded-2xl">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-6 py-3.5 rounded-xl text-base font-bold transition-colors ${
              tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* La venta en curso se mantiene montada (oculta) para no perder el carrito al cambiar de pestaña */}
      <div className={tab === 'venta' ? '' : 'hidden'}>
        <PosVenta />
      </div>
      {/* "Pedidos de hoy" se monta solo al abrirla: carga datos frescos y evita consultas en segundo plano */}
      {tab === 'hoy' && <PedidosHoyPanel />}
    </div>
  );
}
