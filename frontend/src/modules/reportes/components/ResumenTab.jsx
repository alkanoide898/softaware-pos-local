import { Lightbulb, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { formatCLP } from '../../../shared/utils/formatters';
import { generarResumenHumano } from '../resumenHumano';
import { Section, KpiCard, BarList, EmptyState } from './ui';
import { HoraChart } from './HoraChart';

const METODO_LABEL = { efectivo: 'Efectivo', debito: 'Débito', credito: 'Crédito', transferencia: 'Transferencia' };
const ENTREGA_LABEL = { local: 'En el local', retiro: 'Retiro', delivery: 'Delivery' };

function VariacionBadge({ variacion }) {
  if (variacion === null || variacion === undefined) {
    return (
      <span className="text-[11px] font-bold rounded-full px-2 py-0.5 bg-slate-100 text-slate-500 whitespace-nowrap">
        Sin comparar
      </span>
    );
  }
  const sube = variacion > 0;
  const baja = variacion < 0;
  const Icon = sube ? TrendingUp : baja ? TrendingDown : Minus;
  const cls = sube
    ? 'bg-emerald-100 text-emerald-800'
    : baja
      ? 'bg-rose-100 text-rose-800'
      : 'bg-slate-100 text-slate-600';
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-bold rounded-full px-2 py-0.5 whitespace-nowrap ${cls}`}>
      <Icon className="w-3 h-3" />
      {sube ? '+' : ''}
      {variacion.toLocaleString('es-CL')}%
    </span>
  );
}

export function ResumenTab({ data }) {
  const frases = generarResumenHumano(data);
  const comp = data.comparativa;
  const etiquetaPeriodoAnterior =
    comp.periodo_anterior.desde === comp.periodo_anterior.hasta
      ? comp.periodo_anterior.desde
      : `${comp.periodo_anterior.desde} a ${comp.periodo_anterior.hasta}`;

  return (
    <div className="space-y-5">
      {frases.length > 0 && (
        <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 px-4 py-3">
          <Lightbulb className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5 text-sm text-amber-950">
            {frases.map((f) => (
              <p key={f}>{f}</p>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <KpiCard
          label="Total vendido"
          value={formatCLP(data.total_vendido)}
          badge={<VariacionBadge variacion={comp.variacion_porcentual} />}
          footer={`Periodo anterior (${etiquetaPeriodoAnterior}): ${formatCLP(comp.total_anterior)}`}
        />
        <KpiCard
          label="Pedidos válidos"
          value={data.pedidos_validos.toLocaleString('es-CL')}
          footer={
            data.pedidos_cancelados > 0
              ? `${data.pedidos_cancelados} cancelados · ${formatCLP(data.monto_cancelado)}`
              : 'Sin cancelaciones'
          }
        />
        <KpiCard label="Ticket promedio" value={formatCLP(data.ticket_promedio)} footer="Venta promedio por pedido" />
        <KpiCard label="Ingresos por extras" value={formatCLP(data.total_extras)} footer="Incluidos en el total vendido" />
      </div>

      <Section title="Ventas por hora" subtitle="Pasa el mouse sobre una barra para ver el detalle">
        <HoraChart porHora={data.por_hora} />
      </Section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Section title="Por método de pago">
          {data.por_metodo_pago.length === 0 ? (
            <EmptyState>Sin ventas en el periodo.</EmptyState>
          ) : (
            <BarList
              items={data.por_metodo_pago}
              getLabel={(i) => METODO_LABEL[i.metodo_pago] || i.metodo_pago}
              getValue={(i) => i.total}
              getSecondary={(i) => `${i.pedidos} ped.`}
              formatValue={formatCLP}
            />
          )}
        </Section>
        <Section title="Por tipo de entrega">
          {data.por_tipo_entrega.length === 0 ? (
            <EmptyState>Sin ventas en el periodo.</EmptyState>
          ) : (
            <BarList
              items={data.por_tipo_entrega}
              getLabel={(i) => ENTREGA_LABEL[i.tipo_entrega] || i.tipo_entrega}
              getValue={(i) => i.total}
              getSecondary={(i) => `${i.pedidos} ped.`}
              formatValue={formatCLP}
            />
          )}
        </Section>
      </div>
    </div>
  );
}
