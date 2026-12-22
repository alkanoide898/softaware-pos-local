const express = require('express');
// Aislamiento entre m��dulos: solo la interfaz pǧblica de `auth`
const { authenticateJWT, authorizeRoles, ROLES } = require('../auth');
const controller = require('./reportesController');

const router = express.Router();

// Reportes: informaci��n sensible de ventas, exclusivo para administradores
router.use(authenticateJWT, authorizeRoles(ROLES.ADMIN));

router.get('/resumen-ventas', controller.resumenVentas);
router.get('/resumen', controller.resumenVentas);
router.get('/top-productos', controller.topProductos);
router.get('/dashboard', controller.dashboard);
router.get('/productos-extras', controller.productosExtras);
router.get('/operacion', controller.operacion);
router.get('/exportar-csv', controller.exportarCsv);

module.exports = router;
