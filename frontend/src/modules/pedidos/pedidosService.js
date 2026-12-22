import { apiRequest } from '../../shared/utils/apiClient';

/**
 * Servicio HTTP exclusivo del dominio Pedidos en el frontend.
 * Los componentes React nunca llaman a fetch directamente.
 */

/** Crea un pedido. Solo se envían producto_id y cantidad: el servidor calcula precios y totales. */
export async function crearPedido(datos) {
  const response = await apiRequest('/pedidos', { method: 'POST', body: datos });
  return response.data.pedido;
}

export async function listPedidos({ estado, tipoEntrega, fecha, limit } = {}) {
  const params = new URLSearchParams();
  if (estado) params.set('estado', estado);
  if (tipoEntrega) params.set('tipo_entrega', tipoEntrega);
  if (fecha) params.set('fecha', fecha);
  if (limit) params.set('limit', String(limit));
  const query = params.toString();
  const response = await apiRequest(`/pedidos${query ? `?${query}` : ''}`);
  return response.data.pedidos;
}

export async function listPedidosCocina() {
  const response = await apiRequest('/pedidos/cocina');
  return response.data.pedidos;
}

export async function cambiarEstado(id, estado) {
  const response = await apiRequest(`/pedidos/${id}/estado`, { method: 'PATCH', body: { estado } });
  return response.data.pedido;
}

export async function actualizarPago(id, { pagado, metodo_pago }) {
  const body = {};
  if (pagado !== undefined) body.pagado = pagado;
  if (metodo_pago !== undefined) body.metodo_pago = metodo_pago;
  const response = await apiRequest(`/pedidos/${id}/pago`, { method: 'PATCH', body });
  return response.data.pedido;
}
