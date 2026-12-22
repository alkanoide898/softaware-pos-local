import { Loader2 } from 'lucide-react';

/** Contenedor de sección con título opcional. */
export function Section({ title, subtitle, children, action }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {(title || action) && (
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ children }) {
  return <p className="text-sm text-slate-500 py-8 px-5 text-center">{children}</p>;
}

export function LoadingBlock({ label = 'Cargando datos...' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-slate-500" role="status">
      <Loader2 className="w-5 h-5 animate-spin" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

/** Tarjeta de indicador: etiqueta, valor grande y pie opcional. */
export function KpiCard({ label, value, badge, footer, tone = 'text-slate-900' }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col gap-1.5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-semibold text-slate-500">{label}</span>
        {badge}
      </div>
      <div className={`text-2xl sm:text-3xl font-extrabold tabular-nums ${tone}`}>{value}</div>
      {footer && <div className="text-xs text-slate-500">{footer}</div>}
    </div>
  );
}

/** Tabla simple con scroll horizontal. `columns`: [{ key, label, align, render }] */
export function DataTable({ columns, rows, rowKey }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={`px-4 py-2.5 whitespace-nowrap ${c.align === 'right' ? 'text-right' : ''}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, i) => (
            <tr key={rowKey ? rowKey(row) : i} className="hover:bg-slate-50/60">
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
              <span className="font-semibold text-slate-800">{getLabel(item)}</span>
              <span className="tabular-nums text-slate-900 font-bold">
                {formatValue(value)}
                {getSecondary && <span className="ml-2 text-xs font-normal text-slate-500">{getSecondary(item)}</span>}
              </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.max(2, (value / max) * 100)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
