import { apiRequest, STORAGE_KEYS } from '../../shared/utils/apiClient';

/**
 * Servicio HTTP exclusivo del dominio Auth en el frontend.
 * Ningún componente React de este módulo realiza llamadas fetch directas.
 */

export function getStoredSession() {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  const rawUser = localStorage.getItem(STORAGE_KEYS.USER);

  if (!token || !rawUser) return null;

  try {
    const user = JSON.parse(rawUser);
    return { token, user };
  } catch (_err) {
    clearStoredSession();
    return null;
  }
}

export function saveStoredSession(token, user) {
  localStorage.setItem(STORAGE_KEYS.TOKEN, token);
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
}

export function clearStoredSession() {
  localStorage.removeItem(STORAGE_KEYS.TOKEN);
  localStorage.removeItem(STORAGE_KEYS.USER);
}

export async function login(username, password) {
  const response = await apiRequest('/auth/login', {
    method: 'POST',
    body: { username, password },
    skipAuth: true,
  });

  const { token, usuario } = response.data;
  saveStoredSession(token, usuario);
  return usuario;
}

export async function fetchCurrentProfile() {
  const response = await apiRequest('/auth/me', { method: 'GET' });
  const { usuario } = response.data;
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(usuario));
  return usuario;
}

export async function logout() {
  try {
    if (localStorage.getItem(STORAGE_KEYS.TOKEN)) {
      await apiRequest('/auth/logout', { method: 'POST' });
    }
  } catch (_ignoreError) {
    // Aunque el servidor esté apagado, garantizamos limpieza local de sesión
  } finally {
    clearStoredSession();
  }
}

export async function listStaffUsers() {
  const response = await apiRequest('/auth/usuarios', { method: 'GET' });
  return response.data.usuarios;
}

export async function createStaffUser({ nombre, username, password, rol }) {
  const response = await apiRequest('/auth/usuarios', {
    method: 'POST',
    body: { nombre, username, password, rol },
  });
  return response.data.usuario;
}

export async function updateStaffUserStatus(userId, activo) {
  const response = await apiRequest(`/auth/usuarios/${userId}/estado`, {
    method: 'PATCH',
    body: { activo },
  });
  return response.data.usuario;
}

export async function updateStaffUser(userId, { nombre, rol }) {
  const body = { nombre };
  if (rol !== undefined) body.rol = rol;
  const response = await apiRequest(`/auth/usuarios/${userId}`, {
    method: 'PUT',
    body,
  });
  return response.data.usuario;
}

export async function resetStaffUserPassword(userId, password) {
  const response = await apiRequest(`/auth/usuarios/${userId}/password`, {
    method: 'PATCH',
    body: { password },
  });
  return response.data.usuario;
}

/**
 * Cambia la contraseña del usuario autenticado. El backend revoca los tokens previos
 * y entrega una sesión nueva; se guarda de inmediato para no perder la sesión actual.
 */
export async function changeOwnPassword(currentPassword, newPassword) {
  const response = await apiRequest('/auth/cambiar-password', {
    method: 'POST',
    body: { password_actual: currentPassword, password_nueva: newPassword },
  });

  const { token, usuario } = response.data;
  saveStoredSession(token, usuario);
  return usuario;
}
