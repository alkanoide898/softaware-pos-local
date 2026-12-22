const express = require('express');
const { requireBodyFields } = require('../../shared/middlewares/validateRequest');
// Aislamiento entre módulos: solo la interfaz pública de `auth`
const { authenticateJWT, authorizeRoles, ROLES } = require('../auth');
const controller = require('./insumosController');

const router = express.Router();

// Insumos: control de stock exclusivo para administradores
router.use(authenticateJWT, authorizeRoles(ROLES.ADMIN));

router.get('/', controller.listar);
// /alertas va antes de cualquier ruta con :id
router.get('/alertas', controller.alertas);
router.post('/', requireBodyFields(['nombre', 'unidad']), controller.crear);
router.put('/:id', controller.actualizar);
router.post('/:id/movimientos', requireBodyFields(['tipo', 'cantidad']), controller.registrarMovimiento);
router.get('/:id/movimientos', controller.listarMovimientos);

module.exports = router;
