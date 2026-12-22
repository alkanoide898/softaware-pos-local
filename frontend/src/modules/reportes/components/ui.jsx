import { Loader2 } from 'lucide-react';

/** Contenedor de sección con título opcional. */
export function Section({ title, subtitle, children, action }) {
  return (
    <section className="overflow-hidden rounded-3xl border-2 border-brand-100 bg-white shadow-card">
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-brand-50 bg-gradient-to-r from-cream-50 to-white px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-bold text-ink-900">{title}</h2>
            {subtitle && <p className="text-xs font-semibold text-ink-500">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ children }) {
  return <p className="px-5 py-8 text-center text-sm font-semibold text-ink-500">{children}</p>;
}

export function LoadingBlock({ label = 'Cargando datos...' }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-16 font-bold text-ink-500" role="status">
      <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

/** Tarjeta de indicador: etiqueta, valor grande y pie opcional. */
export function KpiCard({ label, value, badge, footer, tone = 'text-ink-900' }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-3xl border-2 border-brand-100 bg-white p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-ink-500">{label}</span>
        {badge}
      </div>
      <div className={`font-display text-2xl font-bold tabular-nums sm:text-3xl ${tone}`}>{value}</div>
      {footer && <div className="text-xs font-semibold text-ink-500">{footer}</div>}
    </div>
  );
}

/** Tabla simple con scroll horizontal. `columns`: [{ key, label, align, render }] */
export function DataTable({ columns, rows, rowKey }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-cream-100 text-left text-xs uppercase tracking-wide text-ink-500">
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={`px-4 py-2.5 whitespace-nowrap ${c.align === 'right' ? 'text-right' : ''}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-50">
          {rows.map((row, i) => (
            <tr key={rowKey ? rowKey(row) : i} className="hover:bg-cream-50/60">
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={`px-4 py-2.5 ${c.align === 'right' ? 'text-right tabular-nums whitespace-nowrap' : ''}`}
                >
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Lista con barra proporcional (desglose por método de pago, tipo de entrega, categoría...). */
export function BarList({ items, getLabel, getValue, getSecondary, formatValue }) {
  const max = Math.max(1, ...items.map(getValue));
  return (
    <ul className="px-5 py-4 space-y-3">
      {items.map((item, i) => {
        const value = getValue(item);
        return (
          <li key={getLabel(item) + i}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-semibold text-ink-800">{getLabel(item)}</span>
              <span className="tabular-nums text-ink-900 font-bold">
                {formatValue(value)}
                {getSecondary && <span className="ml-2 text-xs font-normal text-ink-500">{getSecondary(item)}</span>}
              </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-cream-200 overflow-hidden">
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.max(2, (value / max) * 100)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
