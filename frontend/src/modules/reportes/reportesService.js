import { apiRequest, getStoredToken, API_BASE_URL } from '../../shared/utils/apiClient';

/**
 * Servicio HTTP exclusivo del dominio Reportes y Backups en el frontend.
 * Los componentes React nunca llaman a fetch directamente.
 */

function buildQuery(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export async function getResumenVentas(fecha) {
  const response = await apiRequest(`/reportes/resumen-ventas${buildQuery({ fecha })}`);
  return response.data;
}

export async function getTopProductos({ desde, hasta, limite = 10 } = {}) {
  const response = await apiRequest(`/reportes/top-productos${buildQuery({ desde, hasta, limite })}`);
  return response.data;
}

/** Resumen ejecutivo: totales, comparativa vs periodo anterior, desgloses y ventas por hora. */
export async function getDashboard({ desde, hasta } = {}) {
  const response = await apiRequest(`/reportes/dashboard${buildQuery({ desde, hasta })}`);
  return response.data;
}

/** Top productos, ventas por categoría y top extras del rango. */
export async function getProductosExtras({ desde, hasta, limite } = {}) {
  const response = await apiRequest(`/reportes/productos-extras${buildQuery({ desde, hasta, limite })}`);
  return response.data;
}

/** Turnos de caja cerrados y movimientos de insumos del rango. */
export async function getOperacion({ desde, hasta } = {}) {
  const response = await apiRequest(`/reportes/operacion${buildQuery({ desde, hasta })}`);
  return response.data;
}

/**
 * Descarga el CSV de ventas del rango. Se usa fetch (no apiRequest) porque la respuesta es un
 * archivo, no JSON; se envía el token en el header Authorization y se dispara la descarga.
 */
export async function descargarCsv({ desde, hasta } = {}) {
  const headers = { Accept: 'text/csv' };
  const token = getStoredToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/reportes/exportar-csv${buildQuery({ desde, hasta })}`, { headers });
  } catch (_networkError) {
    throw new Error('No hay conexión con el servidor local del POS. Verifica que el backend esté iniciado.');
  }

  if (!response.ok) {
    if (response.status === 401) window.dispatchEvent(new CustomEvent('pos:unauthorized'));
    let mensaje = `No se pudo generar el CSV (código HTTP ${response.status}).`;
    try {
      const payload = await response.json();
      if (payload?.message) mensaje = payload.message;
    } catch (_parseError) {
      // se mantiene el mensaje genérico
    }
    throw new Error(mensaje);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = 'reporte-ventas.csv';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}

export async function listBackups() {
  const response = await apiRequest('/backups');
  return response.data.backups;
}

export async function crearBackup() {
  const response = await apiRequest('/backups', { method: 'POST' });
  return response.data.backup;
}

export const createBackup = crearBackup;
