import { useCallback, useEffect, useMemo, useState } from 'react';
import { ShoppingCart, RefreshCw } from 'lucide-react';
import * as pedidosService from '../pedidosService';
// Aislamiento entre módulos: se consume únicamente el servicio exportado por `catalogo`
import * as catalogoService from '../../catalogo/catalogoService';
import { formatCLP } from '../../../shared/utils/formatters';
import { Alert } from '../../../shared/components/Alert';
import { ProductPicker } from './ProductPicker';
import { CartPanel } from './CartPanel';
import { parseMontoPagado } from './VueltoCalculator';
import { PedidoCreadoModal } from './PedidoCreadoModal';
import { ExtraPickerModal } from './ExtraPickerModal';

const MAX_CANTIDAD = 100;

const FORM_INICIAL = {
  cliente_nombre: '',
  cliente_telefono: '',
  tipo_entrega: 'local',
  direccion_entrega: '',
  costo_envio: '',
  metodo_pago: 'efectivo',
  pagado: false,
  monto_pagado: '',
  notas: '',
};

// Errores del servidor que indican que el catálogo cambió mientras se armaba el pedido
const CODIGOS_CATALOGO_CAMBIO = ['PRODUCT_UNAVAILABLE', 'CATEGORY_INACTIVE', 'PRODUCT_NOT_FOUND'];

export function PosVenta() {
  const [categorias, setCategorias] = useState([]);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [items, setItems] = useState([]); // [{ key, producto_id, nombre, precio, cantidad, extras: [{ id, nombre, precio }] }]
  const [form, setForm] = useState(FORM_INICIAL);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [pedidoCreado, setPedidoCreado] = useState(null);
  const [cartOpen, setCartOpen] = useState(false); // solo afecta a pantallas pequeñas
  const [extraPicker, setExtraPicker] = useState(null); // producto cuyos extras se están eligiendo

  const loadCatalogo = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [cats, prods] = await Promise.all([
        catalogoService.listCategorias(),
        catalogoService.listProductos(),
      ]);
      setCategorias(cats);
      setProductos(prods);
    } catch (err) {
      setLoadError(err.message || 'No se pudo cargar el catálogo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalogo();
  }, [loadCatalogo]);

  // Solo se vende lo que está disponible y cuya categoría está activa
  const categoriasActivas = useMemo(() => categorias.filter((c) => c.activa), [categorias]);
  const productosVendibles = useMemo(() => {
    const activas = new Set(categoriasActivas.map((c) => c.id));
    return productos.filter((p) => p.disponible && activas.has(p.categoria_id));
  }, [productos, categoriasActivas]);

  // Líneas del carrito cuyo producto dejó de estar vendible tras recargar el catálogo
  const noDisponibles = useMemo(() => {
    if (loading || productos.length === 0) return new Set();
    const vendibles = new Set(productosVendibles.map((p) => p.id));
    return new Set(items.filter((i) => !vendibles.has(i.producto_id)).map((i) => i.key));
  }, [items, productosVendibles, productos.length, loading]);

  // ---- Carrito ----

  const lineKey = (productoId, extras) =>
    `${productoId}|${extras
      .map((e) => e.id)
      .sort((a, b) => a - b)
      .join(',')}`;

  const addToCart = (producto, extras = []) => {
    setSubmitError('');
    const extrasOrdenados = [...extras].sort((a, b) => a.id - b.id);
    const key = lineKey(producto.id, extrasOrdenados);
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, cantidad: Math.min(MAX_CANTIDAD, i.cantidad + 1) } : i
        );
      }
      return [
        ...prev,
        {
          key,
          producto_id: producto.id,
          nombre: producto.nombre,
          precio: producto.precio,
          cantidad: 1,
          extras: extrasOrdenados,
        },
      ];
    });
  };

  // Si el producto tiene extras disponibles, se abre el modal; si no, se agrega directo
  const handlePickProduct = (producto) => {
    const hayExtras = (producto.extras ?? []).some((e) => e.disponible);
    if (hayExtras) {
      setExtraPicker(producto);
    } else {
      addToCart(producto);
    }
  };

  const incItem = (key) =>
    setItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, cantidad: Math.min(MAX_CANTIDAD, i.cantidad + 1) } : i))
    );

  const decItem = (key) =>
    setItems((prev) =>
      prev.flatMap((i) => {
        if (i.key !== key) return [i];
        return i.cantidad <= 1 ? [] : [{ ...i, cantidad: i.cantidad - 1 }];
      })
    );

  const removeItem = (key) => setItems((prev) => prev.filter((i) => i.key !== key));

  const clearAll = () => {
    setItems([]);
    setForm(FORM_INICIAL);
    setSubmitError('');
    setExtraPicker(null);
  };

  const cantidadEnCarrito = (productoId) =>
    items.filter((i) => i.producto_id === productoId).reduce((acc, i) => acc + i.cantidad, 0);

  const precioExtras = (item) => item.extras.reduce((acc, e) => acc + e.precio, 0);

  // ---- Totales (solo informativos; el servidor recalcula) ----
  const subtotal = items.reduce((acc, i) => acc + (i.precio + precioExtras(i)) * i.cantidad, 0);
  const esDelivery = form.tipo_entrega === 'delivery';
  const envioNumber = esDelivery && form.costo_envio !== '' ? Number(form.costo_envio) : 0;
  const envio = Number.isInteger(envioNumber) && envioNumber >= 0 ? envioNumber : 0;
  const total = subtotal + (esDelivery ? envio : 0);
  const totalUnidades = items.reduce((acc, i) => acc + i.cantidad, 0);

  // ---- Confirmación ----
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (items.length === 0) {
      setSubmitError('Agrega al menos un producto al pedido.');
      return;
    }
    if (esDelivery && form.direccion_entrega.trim().length < 5) {
      setSubmitError('Para delivery debes indicar la dirección de entrega.');
      return;
    }
    if (esDelivery && form.costo_envio !== '' && !(Number.isInteger(envioNumber) && envioNumber >= 0)) {
      setSubmitError('El costo de envío debe ser un número entero mayor o igual a 0.');
      return;
    }

    // "Paga con" es opcional y solo aplica a efectivo; el servidor calcula el vuelto
    const montoPagado = parseMontoPagado(form.monto_pagado);
    if (form.metodo_pago === 'efectivo' && montoPagado !== null) {
      if (Number.isNaN(montoPagado)) {
        setSubmitError('"Paga con" debe ser un número entero mayor o igual a 0.');
        return;
      }
      if (montoPagado < total) {
        setSubmitError('El monto con el que paga el cliente es menor al total del pedido.');
        return;
      }
    }

    // Solo se envían ids y cantidades: nunca precios ni totales
    const payload = {
      tipo_entrega: form.tipo_entrega,
      cliente_nombre: form.cliente_nombre.trim(),
      cliente_telefono: form.cliente_telefono.trim(),
      metodo_pago: form.metodo_pago,
      pagado: form.pagado,
      monto_pagado: form.metodo_pago === 'efectivo' && montoPagado !== null ? montoPagado : undefined,
      notas: form.notas.trim(),
      items: items.map((i) => ({
        producto_id: i.producto_id,
        cantidad: i.cantidad,
        extra_ids: i.extras.map((e) => e.id),
      })),
    };
    if (esDelivery) {
      payload.direccion_entrega = form.direccion_entrega.trim();
      payload.costo_envio = form.costo_envio === '' ? 0 : envioNumber;
    }

    setSubmitting(true);
    try {
      const pedido = await pedidosService.crearPedido(payload);
      setPedidoCreado(pedido);
      setItems([]);
      setForm(FORM_INICIAL);
      setCartOpen(false);
      setExtraPicker(null);
    } catch (err) {
      setSubmitError(err.message || 'No se pudo registrar el pedido. Inténtalo nuevamente.');
      if (CODIGOS_CATALOGO_CAMBIO.includes(err.code)) {
        loadCatalogo(); // refresca lo vendible y marca las líneas afectadas en el carrito
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && categorias.length === 0 && productos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 font-extrabold text-ink-500">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
        Cargando carta...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {loadError && (
        <Alert type="error">
          {loadError}{' '}
          <button type="button" onClick={loadCatalogo} className="underline font-bold">
            Reintentar
          </button>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_26rem] gap-5 items-start pb-24 lg:pb-0">
        <section aria-label="Productos" className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={loadCatalogo}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-2xl border-2 border-brand-100 bg-white/80 px-4 py-2.5 text-sm font-extrabold text-ink-600 shadow-sm transition-all hover:border-brand-200 hover:bg-white hover:text-brand-700 active:scale-[0.97]"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              Actualizar carta
            </button>
          </div>
          <ProductPicker
            categorias={categoriasActivas}
            productos={productosVendibles}
            cantidadEnCarrito={cantidadEnCarrito}
            onAdd={handlePickProduct}
          />
        </section>

        {/* Carrito: columna fija en pantallas grandes; pantalla completa al abrirlo en móvil/tablet */}
        <aside
          aria-label="Carrito"
          className={
            cartOpen
              ? 'fixed inset-0 z-40 overflow-y-auto bg-cream-100 p-3 lg:static lg:z-auto lg:overflow-visible lg:bg-transparent lg:p-0'
              : 'hidden lg:block'
          }
        >
          <div className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:rounded-2xl">
            <CartPanel
              items={items}
              noDisponibles={noDisponibles}
              form={form}
              onFormChange={(patch) => {
                setSubmitError('');
                setForm((prev) => ({ ...prev, ...patch }));
              }}
              subtotal={subtotal}
              envio={envio}
              total={total}
              submitting={submitting}
              error={submitError}
              onInc={incItem}
              onDec={decItem}
              onRemove={removeItem}
              onClear={clearAll}
              onSubmit={handleSubmit}
              onCloseMobile={() => setCartOpen(false)}
            />
          </div>
        </aside>
      </div>

      {/* Barra inferior para abrir el carrito en móvil/tablet */}
      {!cartOpen && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-brand-100 bg-cream-50/95 p-3 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="btn-touch btn-primary w-full py-4 text-lg"
          >
            <ShoppingCart className="h-6 w-6" aria-hidden="true" />
            {totalUnidades === 0 ? 'Ver pedido' : `Ver pedido (${totalUnidades}) · ${formatCLP(total)}`}
          </button>
        </div>
      )}

      {extraPicker && (
        <ExtraPickerModal
          producto={extraPicker}
          onConfirm={(extras) => {
            addToCart(extraPicker, extras);
            setExtraPicker(null);
          }}
          onClose={() => setExtraPicker(null)}
        />
      )}

      {pedidoCreado && <PedidoCreadoModal pedido={pedidoCreado} onClose={() => setPedidoCreado(null)} />}
    </div>
  );
}
