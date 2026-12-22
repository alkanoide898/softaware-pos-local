import { apiRequest } from '../../shared/utils/apiClient';

/**
 * Servicio HTTP exclusivo del dominio Caja (turnos y movimientos de efectivo).
 * Los componentes React nunca llaman a fetch directamente.
 */

/** Turno abierto con totales en vivo, o null si no hay. */
export async function getTurnoActual() {
  const response = await apiRequest('/caja/actual');
  return response.data.turno;
}

export async function abrirCaja({ monto_inicial, observaciones }) {
  const body = { monto_inicial };
  if (observaciones) body.observaciones = observaciones;
  const response = await apiRequest('/caja/abrir', { method: 'POST', body });
  return response.data.turno;
}

export async function registrarMovimiento({ tipo, monto, motivo }) {
  const response = await apiRequest('/caja/movimientos', { method: 'POST', body: { tipo, monto, motivo } });
  return response.data; // { movimiento, turno }
}

export async function cerrarCaja({ efectivo_contado, observaciones }) {
  const body = { efectivo_contado };
  if (observaciones) body.observaciones = observaciones;
  const response = await apiRequest('/caja/cerrar', { method: 'POST', body });
  return response.data.turno;
}

export async function listHistorial({ limit } = {}) {
  const params = new URLSearchParams();
  if (limit) params.set('limit', String(limit));
  const query = params.toString();
  const response = await apiRequest(`/caja/historial${query ? `?${query}` : ''}`);
  return response.data.turnos;
}
