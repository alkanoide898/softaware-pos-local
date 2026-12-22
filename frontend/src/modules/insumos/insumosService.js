import { apiRequest } from '../../shared/utils/apiClient';

/**
 * Servicio HTTP exclusivo del dominio Insumos (stock de ingredientes) en el frontend.
 * Los componentes React nunca llaman a fetch directamente.
 */

/** Evento global para que el Navbar refresque el badge de alertas tras cambios en insumos. */
export const INSUMOS_ALERTAS_EVENT = 'pos:insumos-alertas';

export async function listInsumos({ soloBajo = false } = {}) {
  const params = new URLSearchParams();
  if (soloBajo) params.set('solo_bajo', 'true');
  const query = params.toString();
  const response = await apiRequest(`/insumos${query ? `?${query}` : ''}`);
  return response.data.insumos;
}

export async function listAlertas() {
  const response = await apiRequest('/insumos/alertas');
  const data = response.data || {};
  const insumos = data.insumos || data.alertas || [];
  return { insumos, total: typeof data.total === 'number' ? data.total : insumos.length };
}

export async function createInsumo({ nombre, unidad, stock_actual, stock_minimo }) {
  const response = await apiRequest('/insumos', {
    method: 'POST',
    body: { nombre, unidad, stock_actual, stock_minimo },
  });
  return response.data.insumo;
}

export async function updateInsumo(id, { nombre, unidad, stock_minimo, activo }) {
  const response = await apiRequest(`/insumos/${id}`, {
    method: 'PUT',
    body: { nombre, unidad, stock_minimo, activo },
  });
  return response.data.insumo;
}

export async function registrarMovimiento(id, { tipo, cantidad, motivo }) {
  const response = await apiRequest(`/insumos/${id}/movimientos`, {
    method: 'POST',
    body: { tipo, cantidad, motivo },
  });
  return response.data; // { insumo, movimiento }
}

export async function listMovimientos(id, { limit } = {}) {
  const params = new URLSearchParams();
  if (limit) params.set('limit', String(limit));
  const query = params.toString();
  const response = await apiRequest(`/insumos/${id}/movimientos${query ? `?${query}` : ''}`);
  return response.data.movimientos;
}
