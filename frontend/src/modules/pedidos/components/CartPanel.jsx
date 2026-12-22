import { Minus, Plus, Trash2, ShoppingCart, X, AlertTriangle } from 'lucide-react';
import { formatCLP } from '../../../shared/utils/formatters';
import { Alert } from '../../../shared/components/Alert';
import { VueltoCalculator } from './VueltoCalculator';
import { TIPO_ENTREGA_OPTIONS, METODO_PAGO_OPTIONS } from '../pedidosConstants';

const MAX_CANTIDAD = 100;

function OptionButtons({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length > 3 ? 2 : options.length}, minmax(0, 1fr))` }}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={`py-3.5 rounded-xl text-sm font-bold border-2 transition active:scale-[0.97] ${
            value === opt.value
              ? 'border-brand-600 bg-brand-600 text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

const inputClass =
  'w-full px-3.5 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none';

/**
 * Carrito + datos del pedido. Los montos mostrados aquí son solo informativos:
 * el servidor recalcula precios y total al crear el pedido.
 */
export function CartPanel({
  items,
  noDisponibles,
  form,
  onFormChange,
  subtotal,
  envio,
  total,
  submitting,
  error,
  onInc,
  onDec,
  onRemove,
  onClear,
  onSubmit,
  onCloseMobile,
}) {
  const esDelivery = form.tipo_entrega === 'delivery';
  const hayNoDisponibles = items.some((i) => noDisponibles.has(i.key));
  const sinItems = items.length === 0;

  return (
    <form onSubmit={onSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-sm" noValidate>
      <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-200">
        <div className="flex items-center gap-2 font-bold text-slate-900 text-lg">
          <ShoppingCart className="w-5 h-5 text-brand-600" />
          Pedido actual
        </div>
        <div className="flex items-center gap-1">
          {!sinItems && (
            <button
              type="button"
              onClick={onClear}
              className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-500 hover:text-rose-700 hover:bg-rose-50"
            >
              Vaciar
            </button>
          )}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Volver a los productos"
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-5">
        {/* Ítems */}
        {sinItems ? (
          <p className="text-center text-slate-500 py-6">
            Toca un producto para agregarlo al pedido.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((item) => {
              const agotado = noDisponibles.has(item.key);
              const extrasTotal = item.extras.reduce((acc, e) => acc + e.precio, 0);
              const precioUnitario = item.precio + extrasTotal;
              return (
                <li key={item.key} className="py-3 first:pt-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 leading-snug">{item.nombre}</div>
                      <div className="text-sm text-slate-500">{formatCLP(precioUnitario)} c/u</div>
                      {item.extras.length > 0 && (
                        <ul className="mt-0.5 space-y-0.5">
                          {item.extras.map((e) => (
                            <li key={e.id} className="text-xs font-medium text-slate-500 leading-snug">
                              + {e.nombre} ({formatCLP(e.precio)})
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="font-bold text-slate-900 whitespace-nowrap">
                      {formatCLP(precioUnitario * item.cantidad)}
                    </div>
                  </div>
                  {agotado && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-rose-700">
                      <AlertTriangle className="w-4 h-4" />
                      Ya no está disponible. Quítalo para continuar.
                    </div>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onDec(item.key)}
                        aria-label={`Quitar una unidad de ${item.nombre}`}
                        className="w-12 h-12 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center active:scale-95"
                      >
                        <Minus className="w-5 h-5" />
                      </button>
                      <span className="w-12 text-center text-xl font-extrabold tabular-nums">
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => onInc(item.key)}
                        disabled={item.cantidad >= MAX_CANTIDAD}
                        aria-label={`Agregar una unidad de ${item.nombre}`}
                        className="w-12 h-12 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center active:scale-95 disabled:opacity-40"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(item.key)}
                      aria-label={`Eliminar ${item.nombre} del pedido`}
                      className="w-12 h-12 rounded-xl text-rose-600 hover:bg-rose-50 flex items-center justify-center active:scale-95"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Tipo de entrega */}
        <div className="space-y-2">
          <div className="text-sm font-bold text-slate-700">Tipo de entrega</div>
          <OptionButtons
            label="Tipo de entrega"
            options={TIPO_ENTREGA_OPTIONS}
            value={form.tipo_entrega}
            onChange={(v) => onFormChange({ tipo_entrega: v })}
          />
        </div>

        {esDelivery && (
          <div className="space-y-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <label htmlFor="pos-direccion" className="block text-sm font-bold text-slate-700 mb-1">
                Dirección de entrega
              </label>
              <input
                id="pos-direccion"
                type="text"
                maxLength={200}
                value={form.direccion_entrega}
                onChange={(e) => onFormChange({ direccion_entrega: e.target.value })}
                placeholder="Calle, número, comuna"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pos-envio" className="block text-sm font-bold text-slate-700 mb-1">
                Costo de envío (CLP)
              </label>
              <input
                id="pos-envio"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={form.costo_envio}
                onChange={(e) => onFormChange({ costo_envio: e.target.value })}
                placeholder="0"
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* Cliente */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="pos-nombre" className="block text-sm font-bold text-slate-700 mb-1">
              Nombre del cliente
            </label>
            <input
              id="pos-nombre"
              type="text"
              maxLength={80}
              value={form.cliente_nombre}
              onChange={(e) => onFormChange({ cliente_nombre: e.target.value })}
              placeholder="Opcional"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="pos-telefono" className="block text-sm font-bold text-slate-700 mb-1">
              Teléfono
            </label>
            <input
              id="pos-telefono"
              type="tel"
              maxLength={20}
              value={form.cliente_telefono}
              onChange={(e) => onFormChange({ cliente_telefono: e.target.value })}
              placeholder="+56 9 ..."
              className={inputClass}
            />
          </div>
        </div>

        {/* Notas */}
        <div>
          <label htmlFor="pos-notas" className="block text-sm font-bold text-slate-700 mb-1">
            Notas para cocina
          </label>
          <textarea
            id="pos-notas"
            rows={2}
            maxLength={500}
            value={form.notas}
            onChange={(e) => onFormChange({ notas: e.target.value })}
            placeholder="Ej: sin cebollín, salsa aparte"
            className={inputClass}
          />
        </div>

        {/* Pago */}
        <div className="space-y-2">
          <div className="text-sm font-bold text-slate-700">Método de pago</div>
          <OptionButtons
            label="Método de pago"
            options={METODO_PAGO_OPTIONS}
            value={form.metodo_pago}
            onChange={(v) => onFormChange({ metodo_pago: v })}
          />
          <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.pagado}
              onChange={(e) => onFormChange({ pagado: e.target.checked })}
              className="w-6 h-6 accent-brand-600"
            />
            <span className="font-semibold text-slate-800">El cliente ya pagó</span>
          </label>
          {form.metodo_pago === 'efectivo' && (
            <VueltoCalculator
              total={total}
              value={form.monto_pagado}
              onChange={(v) => onFormChange({ monto_pagado: v })}
            />
          )}
        </div>

        {/* Totales */}
        <div className="pt-3 border-t border-slate-200 space-y-1">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatCLP(subtotal)}</span>
          </div>
          {esDelivery && (
            <div className="flex justify-between text-slate-600">
              <span>Envío</span>
              <span className="tabular-nums">{formatCLP(envio)}</span>
            </div>
          )}
          <div className="flex justify-between items-baseline pt-1">
            <span className="text-lg font-bold text-slate-900">Total</span>
            <span className="text-3xl font-extrabold text-slate-900 tabular-nums">{formatCLP(total)}</span>
          </div>
        </div>

        {error && <Alert type="error">{error}</Alert>}

        <button
          type="submit"
          disabled={submitting || sinItems || hayNoDisponibles}
          className="btn-touch w-full py-5 text-lg bg-brand-600 hover:bg-brand-700 text-white shadow-md"
        >
          {submitting ? 'Guardando pedido...' : `Confirmar pedido · ${formatCLP(total)}`}
        </button>
      </div>
    </form>
  );
}
