const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../../config/env');
const AppError = require('../../shared/utils/AppError');
const { cleanString } = require('../../shared/middlewares/validateRequest');
const authRepository = require('./authRepository');

const ROLES = Object.freeze({
  ADMIN: 'admin',
  CAJERO: 'cajero',
  COCINA: 'cocina',
});

const VALID_ROLES = Object.values(ROLES);
const SALT_ROUNDS = 10;

// Hash señuelo válido para igualar tiempos de respuesta cuando el usuario no existe
const DUMMY_BCRYPT_HASH = '$2b$10$CwTycUXWue0Thq9StjUM0uJ8hQvK8n3n8n0vV7Y5v6a8P8S9w0Z1e';

// Protección local en memoria contra ataques de fuerza bruta en login
const loginAttempts = new Map();
const MAX_FAILED_ATTEMPTS = 8;
const LOCK_WINDOW_MS = 5 * 60 * 1000; // 5 minutos

function checkRateLimit(attemptKey) {
  const record = loginAttempts.get(attemptKey);
  if (!record) return;

  const now = Date.now();
  if (now - record.firstAttemptAt > LOCK_WINDOW_MS) {
    loginAttempts.delete(attemptKey);
    return;
  }

  if (record.count >= MAX_FAILED_ATTEMPTS) {
    throw new AppError(
      'Demasiados intentos fallidos. Espera 5 minutos antes de volver a intentar.',
      429,
      'TOO_MANY_LOGIN_ATTEMPTS'
    );
  }
}

function registerFailedAttempt(attemptKey) {
  const now = Date.now();
  const record = loginAttempts.get(attemptKey);
  if (!record || now - record.firstAttemptAt > LOCK_WINDOW_MS) {
    loginAttempts.set(attemptKey, { count: 1, firstAttemptAt: now });
  } else {
    record.count += 1;
  }
}

function clearFailedAttempts(attemptKey) {
  loginAttempts.delete(attemptKey);
}

/**
 * Serializa únicamente campos públicos seguros (garantiza que nunca salga password_hash).
 */
function toSafeUserDTO(userRow) {
  return {
    id: userRow.id,
    nombre: userRow.nombre,
    username: userRow.username,
    rol: userRow.rol,
    activo: Boolean(userRow.activo),
    creado_en: userRow.creado_en,
  };
}

/** Firma el JWT con la versión de sesión actual; al incrementarla, el token queda revocado. */
function issueToken(userRow) {
  return jwt.sign(
    {
      sub: userRow.id,
      username: userRow.username,
      rol: userRow.rol,
      ver: userRow.token_version,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function parseBooleanStrict(value, fieldName) {
  if (typeof value !== 'boolean') {
    throw new AppError(
      `El campo "${fieldName}" es obligatorio y debe ser verdadero o falso.`,
      400,
      'INVALID_BOOLEAN'
    );
  }
  return value;
}

async function login({ username, password, clientIp = 'local' }) {
  const cleanUser = cleanString(username);
  const rawPassword = typeof password === 'string' ? password : '';

  if (!cleanUser || !rawPassword) {
    throw new AppError('Debes ingresar tu usuario y contraseña.', 400, 'INVALID_CREDENTIALS_INPUT');
  }

  const attemptKey = `${clientIp}:${cleanUser.toLowerCase()}`;
  checkRateLimit(attemptKey);

  const user = authRepository.findByUsernameForLogin(cleanUser);

  if (!user) {
    await bcrypt.compare(rawPassword, DUMMY_BCRYPT_HASH);
    registerFailedAttempt(attemptKey);
    throw new AppError('Usuario o contraseña incorrectos.', 401, 'INVALID_CREDENTIALS');
  }

  const passwordMatch = await bcrypt.compare(rawPassword, user.password_hash);
  if (!passwordMatch) {
    registerFailedAttempt(attemptKey);
    throw new AppError('Usuario o contraseña incorrectos.', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.activo) {
    throw new AppError(
      'Tu cuenta se encuentra desactivada. Solicita acceso al administrador.',
      403,
      'USER_DISABLED'
    );
  }

  clearFailedAttempts(attemptKey);

  const safeUser = toSafeUserDTO(user);
  const token = issueToken(user);

  return {
    token,
    usuario: safeUser,
  };
}

/** Cierra la sesión del usuario en el servidor: todos sus JWT vigentes quedan revocados. */
function logoutUser(userId) {
  const numericId = Number(userId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new AppError('Sesión no válida.', 401, 'UNAUTHENTICATED');
  }
  const revoked = authRepository.incrementTokenVersion(numericId);
  if (!revoked) {
    throw new AppError('Usuario no encontrado.', 401, 'USER_NOT_FOUND');
  }
}

function getAuthenticatedProfile(userId) {
  const user = authRepository.findPublicById(userId);
  if (!user) {
    throw new AppError('Usuario no encontrado.', 401, 'USER_NOT_FOUND');
  }
  if (!user.activo) {
    throw new AppError('Tu cuenta ha sido desactivada.', 403, 'USER_DISABLED');
  }
  return toSafeUserDTO(user);
}

function listUsers() {
  return authRepository.listAllPublic().map(toSafeUserDTO);
}

async function createUser({ nombre, username, password, rol }) {
  const cleanNombre = cleanString(nombre);
  const cleanUsername = cleanString(username).toLowerCase();
  const cleanRol = cleanString(rol).toLowerCase();
  const rawPassword = typeof password === 'string' ? password : '';

  if (cleanNombre.length < 2) {
    throw new AppError('El nombre debe tener al menos 2 caracteres.', 400, 'INVALID_NAME');
  }
  if (!/^[a-z0-9._-]{3,30}$/.test(cleanUsername)) {
    throw new AppError(
      'El nombre de usuario debe tener entre 3 y 30 caracteres (letras, números, punto, guion).',
      400,
      'INVALID_USERNAME'
    );
  }
  validatePassword(rawPassword);
  if (!VALID_ROLES.includes(cleanRol)) {
    throw new AppError(
      `El rol debe ser uno de los siguientes: ${VALID_ROLES.join(', ')}.`,
      400,
      'INVALID_ROLE'
    );
  }

  if (authRepository.findByUsernameForLogin(cleanUsername)) {
    throw new AppError(
      `El usuario "${cleanUsername}" ya está registrado.`,
      409,
      'USERNAME_TAKEN'
    );
  }

  const passwordHash = await bcrypt.hash(rawPassword, SALT_ROUNDS);
  const created = authRepository.createUser({
    nombre: cleanNombre,
    username: cleanUsername,
    passwordHash,
    rol: cleanRol,
  });

  return toSafeUserDTO(created);
}

function parseUserId(value) {
  const numericId = Number(value);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new AppError('Identificador de usuario inválido.', 400, 'INVALID_USER_ID');
  }
  return numericId;
}

function validatePassword(rawPassword) {
  if (typeof rawPassword !== 'string' || rawPassword.length < 6) {
    throw new AppError('La contraseña debe tener al menos 6 caracteres.', 400, 'WEAK_PASSWORD');
  }
  if (rawPassword.length > 72) {
    throw new AppError('La contraseña no puede superar los 72 caracteres.', 400, 'WEAK_PASSWORD');
  }
}

function setUserActiveStatus({ targetUserId, activo, actingAdminId }) {
  const numericId = parseUserId(targetUserId);
  const activoBool = parseBooleanStrict(activo, 'activo');
  const target = authRepository.findPublicById(numericId);
  if (!target) {
    throw new AppError('El usuario indicado no existe.', 404, 'USER_NOT_FOUND');
  }

  if (numericId === Number(actingAdminId) && !activoBool) {
    throw new AppError(
      'No puedes desactivar tu propia cuenta de administrador en uso.',
      400,
      'CANNOT_DISABLE_SELF'
    );
  }

  if (target.rol === ROLES.ADMIN && target.activo && !activoBool) {
    if (authRepository.countActiveAdmins() <= 1) {
      throw new AppError(
        'Debe existir al menos un administrador activo.',
        409,
        'LAST_ADMIN'
      );
    }
  }

  const updated = authRepository.updateActiveStatus(numericId, activoBool);
  if (!updated) {
    throw new AppError('El usuario indicado no existe.', 404, 'USER_NOT_FOUND');
  }

  return toSafeUserDTO(updated);
}

/** Edita nombre y rol. Protege la cuenta propia y al último administrador activo. */
function updateUserProfile({ targetUserId, nombre, rol, actingAdminId }) {
  const numericId = parseUserId(targetUserId);
  const target = authRepository.findPublicById(numericId);
  if (!target) {
    throw new AppError('El usuario indicado no existe.', 404, 'USER_NOT_FOUND');
  }

  const cleanNombre = nombre === undefined ? target.nombre : cleanString(nombre);
  const cleanRol = rol === undefined ? target.rol : cleanString(rol).toLowerCase();

  if (cleanNombre.length < 2 || cleanNombre.length > 80) {
    throw new AppError('El nombre debe tener entre 2 y 80 caracteres.', 400, 'INVALID_NAME');
  }
  if (!VALID_ROLES.includes(cleanRol)) {
    throw new AppError(
      `El rol debe ser uno de los siguientes: ${VALID_ROLES.join(', ')}.`,
      400,
      'INVALID_ROLE'
    );
  }
  if (cleanRol !== target.rol) {
    if (numericId === Number(actingAdminId)) {
      throw new AppError('No puedes cambiar tu propio rol.', 400, 'CANNOT_CHANGE_OWN_ROLE');
    }
    if (target.rol === ROLES.ADMIN && target.activo && authRepository.countActiveAdmins() <= 1) {
      throw new AppError(
        'Debe existir al menos un administrador activo.',
        409,
        'LAST_ADMIN'
      );
    }
  }

  return toSafeUserDTO(authRepository.updateProfile(numericId, { nombre: cleanNombre, rol: cleanRol }));
}

/** Restablecimiento de contraseña por un administrador. Revoca las sesiones del usuario. */
async function resetUserPassword({ targetUserId, password }) {
  const numericId = parseUserId(targetUserId);
  validatePassword(password);
  if (!authRepository.findPublicById(numericId)) {
    throw new AppError('El usuario indicado no existe.', 404, 'USER_NOT_FOUND');
  }
  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const updated = authRepository.updatePassword(numericId, hash);
  if (!updated) {
    throw new AppError('El usuario indicado no existe.', 404, 'USER_NOT_FOUND');
  }
  return toSafeUserDTO(authRepository.findPublicById(numericId));
}

/**
 * Cambio de contraseña propio: exige la contraseña actual, revoca los tokens previos
 * y entrega una sesión nueva para que el usuario continúe trabajando sin reingresar.
 */
async function changeOwnPassword({ userId, currentPassword, newPassword }) {
  const user = authRepository.findAuthById(userId);
  if (!user) {
    throw new AppError('Usuario no encontrado.', 401, 'USER_NOT_FOUND');
  }
  if (typeof currentPassword !== 'string' || !(await bcrypt.compare(currentPassword, user.password_hash))) {
    throw new AppError('La contraseña actual no es correcta.', 400, 'INVALID_CURRENT_PASSWORD');
  }
  validatePassword(newPassword);
  if (newPassword === currentPassword) {
    throw new AppError('La nueva contraseña debe ser distinta a la actual.', 400, 'SAME_PASSWORD');
  }
  const hash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  const updated = authRepository.updatePassword(user.id, hash);
  if (!updated) {
    throw new AppError('Usuario no encontrado.', 401, 'USER_NOT_FOUND');
  }
  const refreshed = authRepository.findAuthById(user.id);
  return {
    token: issueToken(refreshed),
    usuario: toSafeUserDTO(refreshed),
  };
}

module.exports = {
  ROLES,
  VALID_ROLES,
  login,
  logoutUser,
  getAuthenticatedProfile,
  listUsers,
  createUser,
  setUserActiveStatus,
  updateUserProfile,
  resetUserPassword,
  changeOwnPassword,
};
