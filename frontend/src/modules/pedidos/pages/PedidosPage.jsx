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
      <div
        role="tablist"
        aria-label="Vistas de caja"
        className="inline-flex rounded-2xl border-2 border-brand-100 bg-white p-1.5 shadow-card"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-6 py-3 text-base font-extrabold transition-all duration-150 ${
              tab === t.id
                ? 'bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-[0_10px_18px_-10px_rgba(225,29,63,0.8)]'
                : 'text-ink-600 hover:bg-brand-50 hover:text-brand-700'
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
