const AppError = require('../../shared/utils/AppError');
// Aislamiento entre módulos: solo se consumen las interfaces públicas de `auth` y `catalogo`
const { ROLES } = require('../auth');
const { catalogoService } = require('../catalogo');
const repo = require('./pedidosRepository');

// ---------- Reglas de negocio ----------

const TIPOS_ENTREGA = ['retiro', 'delivery', 'local'];
const METODOS_PAGO = ['efectivo', 'transferencia', 'debito', 'credito'];
const ESTADOS = ['pendiente', 'en_preparacion', 'listo', 'entregado', 'cancelado'];

const MAX_ITEMS = 50;
const MAX_CANTIDAD = 100;
const MAX_COSTO_ENVIO = 100000;
const MAX_LIMIT = 500;

/** Flujo permitido: pendiente -> en_preparacion -> listo -> entregado | cancelado (solo antes de listo). */
const TRANSICIONES = {
  pendiente: ['en_preparacion', 'cancelado'],
  en_preparacion: ['listo', 'cancelado'],
  listo: ['entregado'],
  entregado: [],
  cancelado: [],
};

/** Qué roles pueden llevar un pedido HACIA cada estado. */
const ROLES_POR_ESTADO_DESTINO = {
  en_preparacion: [ROLES.ADMIN, ROLES.COCINA],
  listo: [ROLES.ADMIN, ROLES.COCINA],
  entregado: [ROLES.ADMIN, ROLES.CAJERO],
  cancelado: [ROLES.ADMIN, ROLES.CAJERO],
};

const ESTADO_LABEL = {
  pendiente: 'Pendiente',
  en_preparacion: 'En preparación',
  listo: 'Listo',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

// ---------- Helpers de validación ----------

function badRequest(message, code = 'VALIDATION_ERROR') {
  return new AppError(message, 400, code);
}

function isPositiveInt(value) {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function parseId(value) {
  const n = Number(value);
  if (typeof value === 'boolean' || value === null || value === '' || !Number.isInteger(n) || n <= 0) {
    throw badRequest('El identificador del pedido no es válido.', 'INVALID_ID');
  }
  return n;
}

function optionalText(value, label, maxLength, fallback = '') {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== 'string') throw badRequest(`${label} debe ser texto.`);
  const text = value.trim();
  if (text.length > maxLength) {
    throw badRequest(`${label} no puede superar los ${maxLength} caracteres.`);
  }
  return text;
}

/** `monto_pagado` opcional: entero >= 0 (la comparación con el total se hace en el servidor). */
function parseMontoPagado(value) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw badRequest('El campo "monto_pagado" debe ser un entero mayor o igual a 0.', 'INVALID_AMOUNT_PAID');
  }
  return value;
}

/** Calcula el vuelto en el servidor; el cliente nunca lo define (se ignora `vuelto` del body). */
function calcularVuelto(montoPagado, total) {
  if (montoPagado < total) {
    throw badRequest(
      `El monto pagado (${montoPagado}) no puede ser menor al total (${total}).`,
      'INSUFFICIENT_AMOUNT_PAID'
    );
  }
  return montoPagado - total;
}

function parseFecha(value) {
  if (value === undefined || value === '') return null;
  let valid = false;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00Z`);
    // Fechas imposibles (mes 13, día 45, 30 de febrero) producen Invalid Date o se "corrigen" solas
    valid = !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
  }
  if (!valid) throw badRequest('La fecha debe tener formato AAAA-MM-DD (ej: 2026-12-19).', 'INVALID_FILTER');
  return value;
}

function parseEnumFilter(value, allowed, label) {
  if (value === undefined || value === '') return null;
  if (!allowed.includes(value)) {
    throw badRequest(`El filtro "${label}" debe ser uno de: ${allowed.join(', ')}.`, 'INVALID_FILTER');
  }
  return value;
}

function parseExtraIdsItem(raw, numeroItem) {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    throw badRequest(
      `Ítem ${numeroItem}: el campo "extra_ids" debe ser un arreglo de identificadores.`,
      'INVALID_EXTRA_IDS'
    );
  }
  const ids = new Set();
  for (const extraId of raw) {
    if (!isPositiveInt(extraId)) {
      throw badRequest(
        `Ítem ${numeroItem}: cada extra_id debe ser un número entero positivo.`,
        'INVALID_EXTRA_ITEM'
      );
    }
    ids.add(extraId);
  }
  return [...ids].sort((a, b) => a - b);
}

/** Valida y normaliza el cuerpo de creación. Ignora por completo precios/totales enviados por el cliente. */
function validarNuevoPedido(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('El cuerpo de la solicitud es inválido.', 'INVALID_BODY');
  }

  // --- Ítems: solo importan producto_id, cantidad y extra_ids ---
  const { items } = body;
  if (!Array.isArray(items) || items.length === 0) {
    throw badRequest('El pedido debe incluir al menos un producto.', 'EMPTY_ITEMS');
  }
  if (items.length > MAX_ITEMS) {
    throw badRequest(`El pedido no puede tener más de ${MAX_ITEMS} líneas.`, 'TOO_MANY_ITEMS');
  }

  const lineasMap = new Map(); // producto + extras -> línea normalizada
  const cantidadPorProducto = new Map();

  items.forEach((item, index) => {
    const n = index + 1;
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw badRequest(`Ítem ${n}: formato inválido.`, 'INVALID_ITEM');
    }
    if (!isPositiveInt(item.producto_id)) {
      throw badRequest(`Ítem ${n}: el producto indicado no es válido.`, 'INVALID_ITEM');
    }
    if (!isPositiveInt(item.cantidad) || item.cantidad > MAX_CANTIDAD) {
      throw badRequest(
        `Ítem ${n}: la cantidad debe ser un número entero entre 1 y ${MAX_CANTIDAD}.`,
        'INVALID_QUANTITY'
      );
    }

    const extraIds = parseExtraIdsItem(item.extra_ids, n);
    const totalProducto = (cantidadPorProducto.get(item.producto_id) || 0) + item.cantidad;
    cantidadPorProducto.set(item.producto_id, totalProducto);

    // Líneas repetidas del mismo producto con los mismos extras se fusionan
    const key = `${item.producto_id}|${extraIds.join(',')}`;
    const existente = lineasMap.get(key);
    if (existente) {
      existente.cantidad += item.cantidad;
    } else {
      lineasMap.set(key, {
        productoId: item.producto_id,
        cantidad: item.cantidad,
        extraIds,
      });
    }
  });

  for (const [productoId, cantidad] of cantidadPorProducto) {
    if (cantidad > MAX_CANTIDAD) {
      throw badRequest(
        `La cantidad total del producto #${productoId} no puede superar ${MAX_CANTIDAD}.`,
        'INVALID_QUANTITY'
      );
    }
  }

  // --- Entrega ---
  const tipoEntrega = body.tipo_entrega;
  if (!TIPOS_ENTREGA.includes(tipoEntrega)) {
    throw badRequest(`El tipo de entrega debe ser uno de: ${TIPOS_ENTREGA.join(', ')}.`, 'INVALID_DELIVERY_TYPE');
  }

  let direccionEntrega = '';
  let costoEnvio = 0;
  if (tipoEntrega === 'delivery') {
    direccionEntrega = optionalText(body.direccion_entrega, 'La dirección de entrega', 200);
    if (direccionEntrega.length < 5) {
      throw badRequest('Para delivery debes indicar la dirección de entrega.', 'ADDRESS_REQUIRED');
    }
    if (body.costo_envio !== undefined && body.costo_envio !== null) {
      const envio = body.costo_envio;
      if (typeof envio !== 'number' || !Number.isInteger(envio) || envio < 0 || envio > MAX_COSTO_ENVIO) {
        throw badRequest(
          'El costo de envío debe ser un número entero mayor o igual a 0 (pesos chilenos, sin decimales).',
          'INVALID_SHIPPING_COST'
        );
      }
      costoEnvio = envio;
    }
  }
  // En retiro/local no hay dirección ni envío: cualquier valor enviado se descarta.

  // --- Cliente, pago y notas ---
  const clienteNombre = optionalText(body.cliente_nombre, 'El nombre del cliente', 80) || 'Cliente';
  const clienteTelefono = optionalText(body.cliente_telefono, 'El teléfono', 20);
  if (clienteTelefono && !/^[0-9+()\-\s]+$/.test(clienteTelefono)) {
    throw badRequest('El teléfono solo puede contener números, espacios, +, - y paréntesis.', 'INVALID_PHONE');
  }

  const metodoPago = body.metodo_pago === undefined || body.metodo_pago === null ? 'efectivo' : body.metodo_pago;
  if (!METODOS_PAGO.includes(metodoPago)) {
    throw badRequest(`El método de pago debe ser uno de: ${METODOS_PAGO.join(', ')}.`, 'INVALID_PAYMENT_METHOD');
  }

  const pagado = body.pagado === undefined || body.pagado === null ? false : body.pagado;
  if (typeof pagado !== 'boolean') {
    throw badRequest('El campo "pagado" debe ser verdadero o falso.', 'INVALID_PAID_FLAG');
  }

  const notas = optionalText(body.notas, 'Las notas', 500);

  return {
    lineas: [...lineasMap.values()],
    tipoEntrega,
    direccionEntrega,
    costoEnvio,
    clienteNombre,
    clienteTelefono,
    metodoPago,
    pagado,
    montoPagado: parseMontoPagado(body.monto_pagado),
    notas,
  };
}

// ---------- Armado de respuestas ----------

function toPedidoDTO(row, detalles, nombresProducto, extrasPorDetalle) {
  return {
    id: row.id,
    numero_orden: row.numero_orden,
    cliente_nombre: row.cliente_nombre,
    cliente_telefono: row.cliente_telefono,
    tipo_entrega: row.tipo_entrega,
    direccion_entrega: row.direccion_entrega,
    costo_envio: row.costo_envio,
    total: row.total,
    metodo_pago: row.metodo_pago,
    pagado: Boolean(row.pagado),
    monto_pagado: row.monto_pagado ?? null,
    vuelto: row.vuelto ?? null,
    estado: row.estado,
    notas: row.notas,
    creado_en: row.creado_en,
    items: detalles.map((d) => ({
      id: d.id,
      producto_id: d.producto_id,
      producto_nombre: nombresProducto.get(d.producto_id) || `Producto #${d.producto_id}`,
      cantidad: d.cantidad,
      precio_unitario: d.precio_unitario,
      subtotal: d.subtotal,
      extras: (extrasPorDetalle.get(d.id) || []).map((e) => ({
        id: e.id,
        extra_id: e.extra_id,
        nombre_extra: e.nombre_extra,
        precio_unitario: e.precio_unitario,
      })),
    })),
  };
}

/** Agrega los ítems y sus extras a una lista de pedidos sin N+1. */
function hidratarPedidos(rows) {
  if (rows.length === 0) return [];

  const detalles = repo.findDetallesByPedidoIds(rows.map((r) => r.id));
  const detallesPorPedido = new Map();
  for (const d of detalles) {
    if (!detallesPorPedido.has(d.pedido_id)) detallesPorPedido.set(d.pedido_id, []);
    detallesPorPedido.get(d.pedido_id).push(d);
  }

  const extrasPorDetalle = new Map();
  for (const e of repo.findExtrasByDetalleIds(detalles.map((d) => d.id))) {
    if (!extrasPorDetalle.has(e.detalle_pedido_id)) extrasPorDetalle.set(e.detalle_pedido_id, []);
    extrasPorDetalle.get(e.detalle_pedido_id).push(e);
  }

  const productoIds = [...new Set(detalles.map((d) => d.producto_id))];
  const nombres = new Map(catalogoService.getProductosPorIds(productoIds).map((p) => [p.id, p.nombre]));

  return rows.map((row) =>
    toPedidoDTO(row, detallesPorPedido.get(row.id) || [], nombres, extrasPorDetalle)
  );
}

// ---------- Casos de uso ----------

function crearPedido(body) {
  const datos = validarNuevoPedido(body);

  const pedidoId = repo.runInTransaction(() => {
    const ahora = repo.getAhoraLocal();
    const numeroOrden = repo.getSiguienteNumeroOrden(ahora.slice(0, 10));

    const pedidoId = repo.insertPedido({
      numeroOrden,
      clienteNombre: datos.clienteNombre,
      clienteTelefono: datos.clienteTelefono,
      tipoEntrega: datos.tipoEntrega,
      direccionEntrega: datos.direccionEntrega,
      costoEnvio: datos.costoEnvio,
      metodoPago: datos.metodoPago,
      pagado: datos.pagado,
      notas: datos.notas,
      creadoEn: ahora,
    });

    // Los precios se leen AQUÍ, desde la base, dentro de la misma transacción
    const productoIds = [...new Set(datos.lineas.map((l) => l.productoId))];
    const productos = new Map(
      catalogoService.getProductosPorIds(productoIds).map((p) => [p.id, p])
    );

    // Extras: existencia global y asociación al producto, también dentro de la transacción
    const extraIdsSolicitados = [...new Set(datos.lineas.flatMap((l) => l.extraIds))];
    const extrasExistentes = new Map();
    const extrasPorProducto = new Map();
    if (extraIdsSolicitados.length > 0) {
      for (const extra of catalogoService.getExtrasPorIds(extraIdsSolicitados)) {
        extrasExistentes.set(extra.id, extra);
      }
      for (const asociacion of catalogoService.getExtrasPorProductoIds(productoIds)) {
        if (!extrasPorProducto.has(asociacion.producto_id)) {
          extrasPorProducto.set(asociacion.producto_id, new Map());
        }
        extrasPorProducto.get(asociacion.producto_id).set(asociacion.id, asociacion);
      }
    }

    let totalItems = 0;
    for (const linea of datos.lineas) {
      const { productoId, cantidad, extraIds } = linea;
      const producto = productos.get(productoId);
      if (!producto) {
        throw new AppError(`El producto #${productoId} no existe.`, 404, 'PRODUCT_NOT_FOUND');
      }
      if (!producto.disponible) {
        throw new AppError(`"${producto.nombre}" está agotado.`, 409, 'PRODUCT_UNAVAILABLE');
      }
      if (!producto.categoria_activa) {
        throw new AppError(
          `La categoría "${producto.categoria_nombre}" está desactivada, no se puede vender "${producto.nombre}".`,
          409,
          'CATEGORY_INACTIVE'
        );
      }

      let costoExtrasUnitario = 0;
      const extrasLinea = [];
      for (const extraId of extraIds) {
        const extra = extrasExistentes.get(extraId);
        if (!extra) {
          throw new AppError(`El extra #${extraId} no existe.`, 404, 'EXTRA_NOT_FOUND');
        }
        const asociacion = extrasPorProducto.get(productoId)?.get(extraId);
        if (!asociacion) {
          throw new AppError(
            `El extra "${extra.nombre}" no aplica al producto "${producto.nombre}".`,
            409,
            'EXTRA_NOT_APPLICABLE'
          );
        }
        if (!asociacion.disponible || !extra.disponible) {
          throw new AppError(`El extra "${extra.nombre}" está agotado.`, 409, 'EXTRA_UNAVAILABLE');
        }
        costoExtrasUnitario += extra.precio;
        extrasLinea.push({
          extraId,
          nombreExtra: extra.nombre,
          precioUnitario: extra.precio,
        });
      }

      // Precio histórico del producto y de sus extras; nunca se confía en montos del cliente
      const subtotal = (producto.precio + costoExtrasUnitario) * cantidad;
      const detalleId = repo.insertDetalle({
        pedidoId,
        productoId,
        cantidad,
        precioUnitario: producto.precio, // precio histórico congelado al momento de la venta
        subtotal,
      });

      for (const extra of extrasLinea) {
        repo.insertDetalleExtra({
          detalleId,
          extraId: extra.extraId,
          nombreExtra: extra.nombreExtra,
          precioUnitario: extra.precioUnitario,
        });
      }

      totalItems += subtotal;
    }

    const totalPedido = totalItems + datos.costoEnvio;
    repo.updateTotal(pedidoId, totalPedido);
    if (datos.metodoPago === 'efectivo' && datos.montoPagado !== null) {
      repo.updateMontoPagado(pedidoId, datos.montoPagado, calcularVuelto(datos.montoPagado, totalPedido));
    }
    return pedidoId;
  });

  return obtenerPedido(pedidoId);
}

function obtenerPedido(id) {
  const pedidoId = parseId(id);
  const row = repo.findPedidoById(pedidoId);
  if (!row) throw new AppError('El pedido indicado no existe.', 404, 'ORDER_NOT_FOUND');
  return hidratarPedidos([row])[0];
}

function listarPedidos({ estado, tipo_entrega: tipoEntrega, fecha, limit } = {}) {
  let limite = 200;
  if (limit !== undefined && limit !== '') {
    limite = Number(limit);
    if (!Number.isInteger(limite) || limite < 1 || limite > MAX_LIMIT) {
      throw badRequest(`El límite debe ser un entero entre 1 y ${MAX_LIMIT}.`, 'INVALID_FILTER');
    }
  }

  const rows = repo.listPedidos({
    estado: parseEnumFilter(estado, ESTADOS, 'estado'),
    tipoEntrega: parseEnumFilter(tipoEntrega, TIPOS_ENTREGA, 'tipo_entrega'),
    fecha: parseFecha(fecha),
    limit: limite,
  });
  return hidratarPedidos(rows);
}

/** Pedidos activos para la cocina (pendiente, en preparación y listos por entregar), el más antiguo primero. */
function listarPedidosCocina() {
  return hidratarPedidos(repo.listPedidosCocina());
}

function cambiarEstado(id, nuevoEstado, rolUsuario) {
  const pedidoId = parseId(id);
  if (!ESTADOS.includes(nuevoEstado)) {
    throw badRequest(`El estado debe ser uno de: ${ESTADOS.join(', ')}.`, 'INVALID_STATE');
  }

  const actual = repo.findPedidoById(pedidoId);
  if (!actual) throw new AppError('El pedido indicado no existe.', 404, 'ORDER_NOT_FOUND');

  // "pendiente" no es destino de ninguna transición: cae directo en el 409 de más abajo
  const rolesPermitidos = ROLES_POR_ESTADO_DESTINO[nuevoEstado];
  if (rolesPermitidos && !rolesPermitidos.includes(rolUsuario)) {
    throw new AppError(
      `Tu rol (${rolUsuario}) no puede cambiar un pedido a "${ESTADO_LABEL[nuevoEstado]}".`,
      403,
      'FORBIDDEN_ROLE'
    );
  }

  if (!TRANSICIONES[actual.estado].includes(nuevoEstado)) {
    throw new AppError(
      `No se puede pasar un pedido de "${ESTADO_LABEL[actual.estado]}" a "${ESTADO_LABEL[nuevoEstado]}".`,
      409,
      'INVALID_TRANSITION'
    );
  }

  // Si otra pantalla (ej: la tablet de cocina) cambió el estado entre medio, no se pisa
  const aplicado = repo.updateEstado(pedidoId, actual.estado, nuevoEstado);
  if (!aplicado) {
    throw new AppError(
      'El pedido cambió de estado desde otra pantalla. Actualiza la vista e inténtalo nuevamente.',
      409,
      'STATE_CONFLICT'
    );
  }

  return obtenerPedido(pedidoId);
}

function actualizarPago(id, { pagado, metodo_pago: metodoPago, monto_pagado: montoPagadoRaw } = {}) {
  const pedidoId = parseId(id);

  const montoPagado = parseMontoPagado(montoPagadoRaw);
  if (pagado === undefined && metodoPago === undefined && montoPagado === null) {
    throw badRequest('Debes indicar "pagado", "metodo_pago" y/o "monto_pagado".', 'MISSING_FIELDS');
  }
  if (pagado !== undefined && typeof pagado !== 'boolean') {
    throw badRequest('El campo "pagado" debe ser verdadero o falso.', 'INVALID_PAID_FLAG');
  }
  if (metodoPago !== undefined && !METODOS_PAGO.includes(metodoPago)) {
    throw badRequest(`El método de pago debe ser uno de: ${METODOS_PAGO.join(', ')}.`, 'INVALID_PAYMENT_METHOD');
  }

  const actual = repo.findPedidoById(pedidoId);
  if (!actual) throw new AppError('El pedido indicado no existe.', 404, 'ORDER_NOT_FOUND');
  if (actual.estado === 'cancelado') {
    throw new AppError('No se puede modificar el pago de un pedido cancelado.', 409, 'ORDER_CANCELLED');
  }

  const metodoFinal = metodoPago ?? actual.metodo_pago;
  repo.runInTransaction(() => {
    repo.updatePago(pedidoId, { pagado, metodoPago });
    if (metodoFinal !== 'efectivo') {
      repo.updateMontoPagado(pedidoId, null, null);
    } else if (montoPagado !== null) {
      repo.updateMontoPagado(pedidoId, montoPagado, calcularVuelto(montoPagado, actual.total));
    } else if (metodoPago !== undefined && metodoPago !== actual.metodo_pago) {
      repo.updateMontoPagado(pedidoId, null, null);
    }
  });
  return obtenerPedido(pedidoId);
}

/**
 * Funciones públicas para el módulo `reportes` (solo lectura). Las fechas ya vienen validadas.
 * Todas excluyen los pedidos cancelados de las ventas.
 */
function obtenerVentasEfectivoDesde(desde, despuesDePedidoId = 0) {
  return repo.getVentasEfectivoDesde(desde, despuesDePedidoId);
}

function obtenerMaxPedidoId() {
  return repo.getMaxPedidoId();
}

function obtenerResumenVentas(fecha) {
  return repo.getResumenVentas(fecha);
}

function obtenerTopProductos({ desde, hasta, limite }) {
  return repo.getTopProductos(desde, hasta, limite);
}

module.exports = {
  obtenerVentasEfectivoDesde,
  obtenerMaxPedidoId,
  obtenerResumenVentas,
  obtenerTopProductos,
  TIPOS_ENTREGA,
  METODOS_PAGO,
  ESTADOS,
  crearPedido,
  obtenerPedido,
  listarPedidos,
  listarPedidosCocina,
  cambiarEstado,
  actualizarPago,
};
