const express = require('express');
const { requireBodyFields } = require('../../shared/middlewares/validateRequest');
// Aislamiento entre módulos: se consume solo la interfaz pública del módulo auth
const { authenticateJWT, authorizeRoles, ROLES } = require('../auth');
const controller = require('./catalogoController');

const router = express.Router();

const soloAdmin = authorizeRoles(ROLES.ADMIN);
const todosLosRoles = authorizeRoles(ROLES.ADMIN, ROLES.CAJERO, ROLES.COCINA);

// Todo el catálogo requiere sesión válida
router.use(authenticateJWT);

// ---------- Categorías ----------
router.get('/categorias', todosLosRoles, controller.listCategorias);
router.post('/categorias', soloAdmin, requireBodyFields(['nombre']), controller.createCategoria);
router.put('/categorias/:id', soloAdmin, requireBodyFields(['nombre']), controller.updateCategoria);
router.patch('/categorias/:id/estado', soloAdmin, controller.setCategoriaActiva);

// ---------- Extras ----------
router.get('/extras', todosLosRoles, controller.listExtras);
router.post('/extras', soloAdmin, requireBodyFields(['nombre', 'precio']), controller.createExtra);
router.put('/extras/:id', soloAdmin, requireBodyFields(['nombre', 'precio']), controller.updateExtra);
router.patch('/extras/:id/disponibilidad', soloAdmin, controller.setExtraDisponibilidad);

// ---------- Productos ----------
router.get('/productos', todosLosRoles, controller.listProductos);
router.get('/productos/:id', todosLosRoles, controller.getProducto);
router.post(
  '/productos',
  soloAdmin,
  requireBodyFields(['categoria_id', 'nombre', 'precio']),
  controller.createProducto
);
router.put(
  '/productos/:id',
  soloAdmin,
  requireBodyFields(['categoria_id', 'nombre', 'precio']),
  controller.updateProducto
);
router.put('/productos/:id/extras', soloAdmin, controller.setProductoExtras);
router.patch('/productos/:id/disponibilidad', soloAdmin, controller.setProductoDisponibilidad);

module.exports = router;
