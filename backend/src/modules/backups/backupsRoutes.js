const express = require('express');
// Aislamiento entre m��dulos: solo la interfaz pǧblica de `auth`
const { authenticateJWT, authorizeRoles, ROLES } = require('../auth');
const controller = require('./backupsController');

const router = express.Router();

// Respaldos: operaci��n sensible, exclusiva para administradores
router.use(authenticateJWT, authorizeRoles(ROLES.ADMIN));

router.get('/', controller.listar);
router.post('/', controller.crear);
router.get('/:nombre', controller.descargar);

module.exports = router;
