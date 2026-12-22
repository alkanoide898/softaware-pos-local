const { db } = require('../../config/database');

/**
 * Repositorio exclusivo del dominio Auth.
 * Regla de seguridad: TODAS las consultas usan parámetros preparados (?) y
 * las consultas públicas NUNCA seleccionan `password_hash`.
 */

const findAuthUserByUsernameStmt = db.prepare(`
  SELECT id, nombre, username, password_hash, rol, activo, token_version, creado_en
  FROM usuarios
  WHERE username = ?
  LIMIT 1
`);

const findSessionUserByIdStmt = db.prepare(`
  SELECT id, nombre, username, rol, activo, token_version
  FROM usuarios
  WHERE id = ?
  LIMIT 1
`);

const findPublicUserByIdStmt = db.prepare(`
  SELECT id, nombre, username, rol, activo, creado_en
  FROM usuarios
  WHERE id = ?
  LIMIT 1
`);

const listPublicUsersStmt = db.prepare(`
  SELECT id, nombre, username, rol, activo, creado_en
  FROM usuarios
  ORDER BY id ASC
`);

const insertUserStmt = db.prepare(`
  INSERT INTO usuarios (nombre, username, password_hash, rol, activo)
  VALUES (?, ?, ?, ?, 1)
`);

// Cambiar el estado también invalida sesiones previas: al reactivar no revive un token antiguo.
const updateUserActiveStmt = db.prepare(`
  UPDATE usuarios
  SET activo = ?, token_version = token_version + 1
  WHERE id = ?
`);

const findAuthUserByIdStmt = db.prepare(`
  SELECT id, nombre, username, password_hash, rol, activo, token_version, creado_en
  FROM usuarios
  WHERE id = ?
  LIMIT 1
`);

const updateUserProfileStmt = db.prepare(`
  UPDATE usuarios
  SET nombre = ?, rol = ?
  WHERE id = ?
`);

// Cualquier cambio de contraseña revoca todas las sesiones existentes de ese usuario.
const updateUserPasswordStmt = db.prepare(`
  UPDATE usuarios
  SET password_hash = ?, token_version = token_version + 1
  WHERE id = ?
`);

const incrementTokenVersionStmt = db.prepare(`
  UPDATE usuarios
  SET token_version = token_version + 1
  WHERE id = ?
`);

const countActiveAdminsStmt = db.prepare(`
  SELECT COUNT(*) AS total FROM usuarios WHERE rol = 'admin' AND activo = 1
`);

function findAuthById(id) {
  return findAuthUserByIdStmt.get(id) || null;
}

function findSessionById(id) {
  return findSessionUserByIdStmt.get(id) || null;
}

function incrementTokenVersion(id) {
  return incrementTokenVersionStmt.run(id).changes > 0;
}

function updateProfile(id, { nombre, rol }) {
  const info = updateUserProfileStmt.run(nombre, rol, id);
  if (info.changes === 0) return null;
  return findPublicById(id);
}

function updatePassword(id, passwordHash) {
  return updateUserPasswordStmt.run(passwordHash, id).changes > 0;
}

function countActiveAdmins() {
  return countActiveAdminsStmt.get().total;
}

function findByUsernameForLogin(username) {
  return findAuthUserByUsernameStmt.get(username) || null;
}

function findPublicById(id) {
  return findPublicUserByIdStmt.get(id) || null;
}

function listAllPublic() {
  return listPublicUsersStmt.all();
}

function createUser({ nombre, username, passwordHash, rol }) {
  const result = insertUserStmt.run(nombre, username, passwordHash, rol);
  return findPublicById(result.lastInsertRowid);
}

function updateActiveStatus(id, activo) {
  const flag = activo ? 1 : 0;
  const info = updateUserActiveStmt.run(flag, id);
  if (info.changes === 0) return null;
  return findPublicById(id);
}

module.exports = {
  findByUsernameForLogin,
  findPublicById,
  findSessionById,
  listAllPublic,
  createUser,
  updateActiveStatus,
  findAuthById,
  updateProfile,
  updatePassword,
  incrementTokenVersion,
  countActiveAdmins,
};
