const express = require('express');
const { requireBodyFields } = require('../../shared/middlewares/validateRequest');
// Aislamiento entre módulos: solo la interfaz pública de `auth`
const { authenticateJWT, authorizeRoles, ROLES } = require('../auth');
const controller = require('./pedidosController');

const router = express.Router();

const todosLosRoles = authorizeRoles(ROLES.ADMIN, ROLES.CAJERO, ROLES.COCINA);
const cajaYAdmin = authorizeRoles(ROLES.ADMIN, ROLES.CAJERO);

router.use(authenticateJWT);

// Lectura: admin, cajero y cocina. (/cocina va antes de /:id)
router.get('/cocina', todosLosRoles, controller.listarCocina);
router.get('/', todosLosRoles, controller.listar);
router.get('/:id', todosLosRoles, controller.obtener);

// Creación: solo caja y admin
router.post('/', cajaYAdmin, controller.crear);

// Cambio de estado: cualquier rol autenticado entra a la ruta, pero el servicio valida
// qué estados puede asignar cada rol (cocina: en_preparacion/listo; cajero: entregado/cancelado).
router.patch('/:id/estado', todosLosRoles, requireBodyFields(['estado']), controller.cambiarEstado);

// Pago: solo caja y admin
router.patch('/:id/pago', cajaYAdmin, controller.actualizarPago);

module.exports = router;
