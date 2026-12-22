const asyncHandler = require('../../shared/utils/asyncHandler');
const authService = require('./authService');

const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const result = await authService.login({
    username,
    password,
    clientIp: req.ip || 'local',
  });

  res.status(200).json({
    ok: true,
    message: `Bienvenido/a, ${result.usuario.nombre}`,
    data: result,
  });
});

const me = asyncHandler(async (req, res) => {
  const usuario = authService.getAuthenticatedProfile(req.user.id);
  res.status(200).json({
    ok: true,
    data: { usuario },
  });
});

const logout = asyncHandler(async (req, res) => {
  authService.logoutUser(req.user.id);
  res.status(200).json({
    ok: true,
    message: 'Sesión cerrada correctamente.',
  });
});

const listUsers = asyncHandler(async (_req, res) => {
  const usuarios = authService.listUsers();
  res.status(200).json({
    ok: true,
    data: { usuarios },
  });
});

const createUser = asyncHandler(async (req, res) => {
  const { nombre, username, password, rol } = req.body;
  const usuario = await authService.createUser({ nombre, username, password, rol });

  res.status(201).json({
    ok: true,
    message: 'Usuario creado exitosamente.',
    data: { usuario },
  });
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const usuario = authService.setUserActiveStatus({
    targetUserId: req.params.id,
    activo: req.body ? req.body.activo : undefined,
    actingAdminId: req.user.id,
  });

  res.status(200).json({
    ok: true,
    message: usuario.activo ? 'Usuario activado.' : 'Usuario desactivado.',
    data: { usuario },
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const { nombre, rol } = req.body || {};
  const usuario = authService.updateUserProfile({
    targetUserId: req.params.id,
    nombre,
    rol,
    actingAdminId: req.user.id,
  });
  res.status(200).json({ ok: true, message: 'Usuario actualizado.', data: { usuario } });
});

const resetPassword = asyncHandler(async (req, res) => {
  const usuario = await authService.resetUserPassword({
    targetUserId: req.params.id,
    password: req.body.password,
  });
  res.status(200).json({ ok: true, message: 'Contraseña restablecida.', data: { usuario } });
});

const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changeOwnPassword({
    userId: req.user.id,
    currentPassword: req.body.password_actual,
    newPassword: req.body.password_nueva,
  });
  res.status(200).json({
    ok: true,
    message: 'Contraseña actualizada correctamente.',
    data: result,
  });
});

module.exports = {
  login,
  me,
  logout,
  listUsers,
  createUser,
  toggleUserStatus,
  updateUser,
  resetPassword,
  changePassword,
};
