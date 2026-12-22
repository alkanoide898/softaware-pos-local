import { useMemo, useState } from 'react';
import { formatCLP } from '../../../shared/utils/formatters';
import { Section, DataTable, BarList, EmptyState } from './ui';

function SortToggle({ value, onChange }) {
  const opts = [
    { id: 'cantidad', label: 'Por cantidad' },
    { id: 'ingresos', label: 'Por ingresos' },
  ];
  return (
    <div role="radiogroup" aria-label="Ordenar productos" className="inline-flex rounded-xl bg-slate-100 p-1">
      {opts.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
            value === o.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ProductosExtrasTab({ data }) {
  const [orden, setOrden] = useState('cantidad');

  const productos = useMemo(() => {
    const copia = [...data.top_productos];
    copia.sort((a, b) => b[orden] - a[orden] || b.cantidad - a.cantidad || a.id - b.id);
    return copia;
  }, [data.top_productos, orden]);

  const columnasProductos = [
    { key: 'pos', label: '#', render: (r) => <span className="text-slate-400 font-bold">{r.pos}</span> },
    { key: 'nombre', label: 'Producto', render: (r) => <span className="font-semibold text-slate-900">{r.nombre}</span> },
    { key: 'categoria', label: 'Categoría', render: (r) => <span className="text-slate-600">{r.categoria}</span> },
    {
      key: 'cantidad',
      label: 'Cantidad',
      align: 'right',
      render: (r) => <span className={orden === 'cantidad' ? 'font-extrabold text-slate-900' : ''}>{r.cantidad}</span>,
    },
    {
      key: 'ingresos',
      label: 'Ingresos',
      align: 'right',
      render: (r) => (
        <span className={orden === 'ingresos' ? 'font-extrabold text-slate-900' : ''}>{formatCLP(r.ingresos)}</span>
      ),
    },
  ];
  // La columna "#" muestra la posición según el orden actual
  const filas = productos.map((p, i) => ({ ...p, pos: i + 1 }));

  return (
    <div className="space-y-5">
      <Section
        title="Productos más vendidos"
        subtitle="Ingresos de producto sin contar extras"
        action={<SortToggle value={orden} onChange={setOrden} />}
      >
        {filas.length === 0 ? (
          <EmptyState>No hay productos vendidos en este periodo.</EmptyState>
        ) : (
          <DataTable columns={columnasProductos} rows={filas} rowKey={(r) => r.id} />
        )}
      </Section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Section title="Ventas por categoría">
          {data.por_categoria.length === 0 ? (
            <EmptyState>Sin ventas por categoría en este periodo.</EmptyState>
          ) : (
            <BarList
              items={data.por_categoria}
              getLabel={(i) => i.categoria}
              getValue={(i) => i.ingresos}
              getSecondary={(i) => `${i.cantidad} un.`}
              formatValue={formatCLP}
            />
          )}
        </Section>

        <Section title="Extras más vendidos">
          {data.top_extras.length === 0 ? (
            <EmptyState>No se vendieron extras en este periodo.</EmptyState>
          ) : (
            <DataTable
              columns={[
                { key: 'nombre_extra', label: 'Extra', render: (r) => <span className="font-semibold">{r.nombre_extra}</span> },
                { key: 'cantidad', label: 'Cantidad', align: 'right' },
                { key: 'ingresos', label: 'Ingresos', align: 'right', render: (r) => formatCLP(r.ingresos) },
              ]}
              rows={data.top_extras}
              rowKey={(r) => r.nombre_extra}
            />
          )}
        </Section>
      </div>
    </div>
  );
}
