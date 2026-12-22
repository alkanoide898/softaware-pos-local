/**
 * Base de la API. Por defecto usa la misma origen (`/api`): funciona en el build
 * servido por el backend (puerto 3001, también desde tablets en la LAN) y en
 * desarrollo a través del proxy de Vite. Solo define VITE_API_URL si la API se
 * despliega en otro host/puerto distinto al de la interfaz.
 */
export const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export const STORAGE_KEYS = {
  TOKEN: 'sushi_pos_jwt_token',
  USER: 'sushi_pos_user_info',
};

export function getStoredToken() {
  return localStorage.getItem(STORAGE_KEYS.TOKEN);
}

/**
 * Cliente HTTP centralizado para comunicación con el backend local Express.
 * Traduce errores de red o respuestas no exitosas en mensajes claros en español.
 */
export async function apiRequest(endpoint, { method = 'GET', body, headers = {}, skipAuth = false } = {}) {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (!skipAuth) {
    const token = getStoredToken();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (_networkError) {
    throw new Error(
      'No hay conexión con el servidor local del POS. Verifica que el backend esté iniciado.'
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch (_parseError) {
    payload = null;
  }

  if (!response.ok) {
    // Si expira o se invalida la sesión en cualquier ruta autenticada, notificar a AuthContext
    if (response.status === 401 && !skipAuth) {
      window.dispatchEvent(new CustomEvent('pos:unauthorized'));
    }

    const errorMessage =
      payload?.message ||
      `Error inesperado en la operación (código HTTP ${response.status}).`;

    const error = new Error(errorMessage);
    error.status = response.status;
    error.code = payload?.code || 'HTTP_ERROR';
    throw error;
  }

  return payload;
}
