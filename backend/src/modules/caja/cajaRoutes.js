const express = require('express');
const { requireBodyFields } = require('../../shared/middlewares/validateRequest');
const { authenticateJWT, authorizeRoles, ROLES } = require('../auth');
const controller = require('./cajaController');

const router = express.Router();

const cajaYAdmin = authorizeRoles(ROLES.ADMIN, ROLES.CAJERO);

router.use(authenticateJWT);

router.get('/actual', cajaYAdmin, controller.actual);
router.post('/abrir', cajaYAdmin, requireBodyFields(['monto_inicial']), controller.abrir);
router.post('/movimientos', cajaYAdmin, requireBodyFields(['tipo', 'monto', 'motivo']), controller.registrarMovimiento);
router.post('/cerrar', cajaYAdmin, requireBodyFields(['efectivo_contado']), controller.cerrar);
router.get('/historial', authorizeRoles(ROLES.ADMIN), controller.historial);

module.exports = router;
