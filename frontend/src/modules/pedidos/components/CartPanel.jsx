import { Minus, Plus, Trash2, ShoppingCart, X, AlertTriangle } from 'lucide-react';
import { formatCLP } from '../../../shared/utils/formatters';
import { Alert } from '../../../shared/components/Alert';
import { VueltoCalculator } from './VueltoCalculator';
import { TIPO_ENTREGA_OPTIONS, METODO_PAGO_OPTIONS } from '../pedidosConstants';

const MAX_CANTIDAD = 100;

function OptionButtons({ options, value, onChange, label }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid gap-2"
      style={{
        gridTemplateColumns: `repeat(${options.length > 3 ? 2 : options.length}, minmax(0, 1fr))`,
      }}
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={`rounded-2xl border-2 py-3.5 text-sm font-extrabold transition-all active:scale-[0.97] ${
            value === opt.value
              ? 'border-brand-600 bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-[0_10px_16px_-10px_rgba(225,29,63,0.8)]'
              : 'border-brand-100 bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50/50'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

const inputClass =
  'w-full rounded-2xl border-2 border-brand-100 bg-cream-50/60 px-3.5 py-3 text-base font-semibold text-ink-900 outline-none transition placeholder:font-medium placeholder:text-ink-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100';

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
    <form
      onSubmit={onSubmit}
      className="overflow-hidden rounded-[1.75rem] border-2 border-brand-100 bg-white shadow-card"
      noValidate
    >
      <div className="flex items-center justify-between gap-2 border-b-2 border-brand-50 bg-gradient-to-r from-cream-50 to-white px-4 py-3.5">
        <div className="flex items-center gap-2.5 font-display text-xl font-bold text-ink-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-sm">
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
          </span>
          Pedido actual
        </div>
        <div className="flex items-center gap-1">
          {!sinItems && (
            <button
              type="button"
              onClick={onClear}
              className="rounded-xl px-3 py-2 text-sm font-extrabold text-ink-500 transition-colors hover:bg-rose-50 hover:text-rose-700"
            >
              Vaciar
            </button>
          )}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Volver a los productos"
            className="rounded-xl p-2 text-ink-600 hover:bg-brand-50 lg:hidden"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div className="space-y-5 p-4">
        {/* Ítems */}
        {sinItems ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <div className="flex h-16 w-16 -rotate-3 items-center justify-center rounded-2xl bg-blush text-brand-600 shadow-sm">
              <ShoppingCart className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="font-extrabold text-ink-500">Toca un producto para agregarlo al pedido.</p>
          </div>
        ) : (
          <ul className="divide-y-2 divide-brand-50">
            {items.map((item) => {
              const agotado = noDisponibles.has(item.key);
              const extrasTotal = item.extras.reduce((acc, e) => acc + e.precio, 0);
              const precioUnitario = item.precio + extrasTotal;
              return (
                <li key={item.key} className="py-3 first:pt-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-extrabold leading-snug text-ink-900">{item.nombre}</div>
                      <div className="text-sm font-semibold text-ink-500">
                        {formatCLP(precioUnitario)} c/u
                      </div>
                      {item.extras.length > 0 && (
                        <ul className="mt-0.5 space-y-0.5">
                          {item.extras.map((e) => (
                            <li key={e.id} className="text-xs font-bold leading-snug text-ink-500">
                              + {e.nombre} ({formatCLP(e.precio)})
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="whitespace-nowrap font-extrabold text-ink-900">
                      {formatCLP(precioUnitario * item.cantidad)}
                    </div>
                  </div>
                  {agotado && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-rose-700">
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                      Ya no está disponible. Quítalo para continuar.
                    </div>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onDec(item.key)}
                        aria-label={`Quitar una unidad de ${item.nombre}`}
                        className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-brand-100 bg-brand-50 text-brand-700 transition-colors hover:bg-brand-100 active:scale-95"
                      >
                        <Minus className="h-5 w-5" />
                      </button>
                      <span className="w-12 text-center text-xl font-extrabold tabular-nums text-ink-900">
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => onInc(item.key)}
                        disabled={item.cantidad >= MAX_CANTIDAD}
                        aria-label={`Agregar una unidad de ${item.nombre}`}
                        className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-brand-100 bg-brand-50 text-brand-700 transition-colors hover:bg-brand-100 active:scale-95 disabled:opacity-40"
                      >
                        <Plus className="h-5 w-5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(item.key)}
                      aria-label={`Eliminar ${item.nombre} del pedido`}
                      className="flex h-12 w-12 items-center justify-center rounded-2xl text-rose-600 transition-colors hover:bg-rose-50 active:scale-95"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Tipo de entrega */}
        <div className="space-y-2">
          <div className="text-sm font-extrabold text-ink-700">Tipo de entrega</div>
          <OptionButtons
            label="Tipo de entrega"
            options={TIPO_ENTREGA_OPTIONS}
            value={form.tipo_entrega}
            onChange={(v) => onFormChange({ tipo_entrega: v })}
          />
        </div>

        {esDelivery && (
          <div className="space-y-3 rounded-2xl border-2 border-brand-100 bg-cream-100/80 p-3.5">
            <div>
              <label htmlFor="pos-direccion" className="mb-1 block text-sm font-extrabold text-ink-700">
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
              <label htmlFor="pos-envio" className="mb-1 block text-sm font-extrabold text-ink-700">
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="pos-nombre" className="mb-1 block text-sm font-extrabold text-ink-700">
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
            <label htmlFor="pos-telefono" className="mb-1 block text-sm font-extrabold text-ink-700">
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
          <label htmlFor="pos-notas" className="mb-1 block text-sm font-extrabold text-ink-700">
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
          <div className="text-sm font-extrabold text-ink-700">Método de pago</div>
          <OptionButtons
            label="Método de pago"
            options={METODO_PAGO_OPTIONS}
            value={form.metodo_pago}
            onChange={(v) => onFormChange({ metodo_pago: v })}
          />
          <label className="flex cursor-pointer select-none items-center gap-3 rounded-2xl border-2 border-brand-100 bg-cream-50/70 p-3.5 transition-colors hover:border-brand-200">
            <input
              type="checkbox"
              checked={form.pagado}
              onChange={(e) => onFormChange({ pagado: e.target.checked })}
              className="h-6 w-6 accent-brand-600"
            />
            <span className="font-extrabold text-ink-800">El cliente ya pagó</span>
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
        <div className="space-y-1.5 rounded-2xl border-2 border-brand-100 bg-cream-100/80 p-4">
          <div className="flex justify-between text-sm font-bold text-ink-600">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatCLP(subtotal)}</span>
          </div>
          {esDelivery && (
            <div className="flex justify-between text-sm font-bold text-ink-600">
              <span>Envío</span>
              <span className="tabular-nums">{formatCLP(envio)}</span>
            </div>
          )}
          <div className="flex items-baseline justify-between pt-1">
            <span className="text-lg font-extrabold text-ink-900">Total</span>
            <span className="font-display text-3xl font-bold tabular-nums text-brand-700">
              {formatCLP(total)}
            </span>
          </div>
        </div>

        {error && <Alert type="error">{error}</Alert>}

        <button
          type="submit"
          disabled={submitting || sinItems || hayNoDisponibles}
          className="btn-touch btn-primary w-full py-5 text-lg"
        >
          {submitting ? 'Guardando pedido...' : `Confirmar pedido · ${formatCLP(total)}`}
        </button>
      </div>
    </form>
  );
}
