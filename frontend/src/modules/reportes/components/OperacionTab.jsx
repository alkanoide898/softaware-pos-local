import { formatCLP, formatDateTimeCL } from '../../../shared/utils/formatters';
import { Section, KpiCard, DataTable, EmptyState } from './ui';

const TIPO_INSUMO = {
  entrada: { label: 'Entradas', tone: 'text-emerald-700' },
  salida: { label: 'Salidas / mermas', tone: 'text-rose-700' },
  ajuste: { label: 'Ajustes', tone: 'text-sky-700' },
};

function formatCantidad(n) {
  return Number(n).toLocaleString('es-CL', { maximumFractionDigits: 2 });
}

function Diferencia({ valor }) {
  const cls = valor === 0 ? 'text-emerald-700' : valor > 0 ? 'text-sky-700' : 'text-rose-700';
  return (
    <span className={`font-bold ${cls}`}>
      {valor > 0 ? '+' : ''}
      {formatCLP(valor)}
    </span>
  );
}

export function OperacionTab({ data }) {
  const { caja, movimientos_insumos: insumos } = data;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-2">Caja</h2>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <KpiCard label="Turnos cerrados" value={caja.turnos_cerrados} />
          <KpiCard
            label="Diferencia total"
            value={<Diferencia valor={caja.total_diferencia} />}
            footer="Suma de contado menos esperado"
          />
          <KpiCard label="Turnos con faltante" value={caja.turnos_con_faltante} tone="text-rose-700" />
          <KpiCard label="Turnos con sobrante" value={caja.turnos_con_sobrante} tone="text-sky-700" />
        </div>
      </div>

      <Section title="Turnos cerrados del periodo">
        {caja.turnos.length === 0 ? (
          <EmptyState>No hay turnos cerrados en este periodo.</EmptyState>
        ) : (
          <DataTable
            rowKey={(t) => t.id}
            rows={caja.turnos}
            columns={[
              { key: 'abierto_en', label: 'Apertura', render: (t) => <span className="whitespace-nowrap">{formatDateTimeCL(t.abierto_en)}</span> },
              { key: 'cerrado_en', label: 'Cierre', render: (t) => <span className="whitespace-nowrap">{formatDateTimeCL(t.cerrado_en)}</span> },
              { key: 'usuario_cierre', label: 'Cerró', render: (t) => t.usuario_cierre || '-' },
              { key: 'monto_inicial', label: 'Inicial', align: 'right', render: (t) => formatCLP(t.monto_inicial) },
              { key: 'total_ventas_efectivo', label: 'Ventas efectivo', align: 'right', render: (t) => formatCLP(t.total_ventas_efectivo) },
              { key: 'efectivo_esperado', label: 'Esperado', align: 'right', render: (t) => formatCLP(t.efectivo_esperado) },
              { key: 'efectivo_contado', label: 'Contado', align: 'right', render: (t) => formatCLP(t.efectivo_contado) },
              { key: 'diferencia', label: 'Diferencia', align: 'right', render: (t) => <Diferencia valor={t.diferencia} /> },
              {
                key: 'observaciones',
                label: 'Obs.',
                render: (t) => (
                  <span className="text-slate-600 block max-w-[12rem] truncate" title={t.observaciones}>
                    {t.observaciones || '-'}
                  </span>
                ),
              },
            ]}
          />
        )}
      </Section>

      <div>
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-2">Movimientos de insumos</h2>
        <div className="grid grid-cols-3 gap-3 mb-5">
          {insumos.resumen.map((r) => {
            const meta = TIPO_INSUMO[r.tipo] || { label: r.tipo, tone: 'text-slate-900' };
            return <KpiCard key={r.tipo} label={meta.label} value={r.movimientos} tone={meta.tone} footer="movimientos" />;
          })}
        </div>

        <Section title="Insumos con más salidas / mermas">
          {insumos.top_salidas.length === 0 ? (
            <EmptyState>No hubo salidas de insumos en este periodo.</EmptyState>
          ) : (
            <DataTable
              rowKey={(r) => r.insumo_id}
              rows={insumos.top_salidas}
              columns={[
                { key: 'nombre', label: 'Insumo', render: (r) => <span className="font-semibold text-slate-900">{r.nombre}</span> },
                { key: 'movimientos', label: 'Salidas', align: 'right' },
                {
                  key: 'cantidad',
                  label: 'Cantidad total',
                  align: 'right',
                  render: (r) => (
                    <span className="font-bold text-slate-900">
                      {formatCantidad(r.cantidad)} {r.unidad}
                    </span>
                  ),
                },
              ]}
            />
          )}
        </Section>
      </div>
    </div>
  );
}
