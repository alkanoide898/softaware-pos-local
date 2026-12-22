const express = require('express');
const { requireBodyFields } = require('../../shared/middlewares/validateRequest');
const { authenticateJWT, authorizeRoles } = require('./authMiddleware');
const { ROLES } = require('./authService');
const authController = require('./authController');

const router = express.Router();

// Rutas públicas de autenticación
router.post('/login', requireBodyFields(['username', 'password']), authController.login);

// Rutas protegidas por sesión activa (cualquier rol autenticado)
router.get('/me', authenticateJWT, authController.me);
router.post('/logout', authenticateJWT, authController.logout);

// Gestión interna de personal (exclusivo para rol 'admin')
router.get('/usuarios', authenticateJWT, authorizeRoles(ROLES.ADMIN), authController.listUsers);
router.post(
  '/usuarios',
  authenticateJWT,
  authorizeRoles(ROLES.ADMIN),
  requireBodyFields(['nombre', 'username', 'password', 'rol']),
  authController.createUser
);
router.patch(
  '/usuarios/:id/estado',
  authenticateJWT,
  authorizeRoles(ROLES.ADMIN),
  authController.toggleUserStatus
);
router.put(
  '/usuarios/:id',
  authenticateJWT,
  authorizeRoles(ROLES.ADMIN),
  authController.updateUser
);
router.patch(
  '/usuarios/:id/password',
  authenticateJWT,
  authorizeRoles(ROLES.ADMIN),
  requireBodyFields(['password']),
  authController.resetPassword
);
router.post(
  '/cambiar-password',
  authenticateJWT,
  requireBodyFields(['password_actual', 'password_nueva']),
  authController.changePassword
);

module.exports = router;
