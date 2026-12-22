const asyncHandler = require('../../shared/utils/asyncHandler');
const insumosService = require('./insumosService');

const listar = asyncHandler(async (req, res) => {
  const insumos = insumosService.listarInsumos({ solo_bajo: req.query.solo_bajo });
  res.status(200).json({ ok: true, data: { insumos } });
});

const alertas = asyncHandler(async (_req, res) => {
  const { insumos, total } = insumosService.listarAlertas();
  res.status(200).json({ ok: true, data: { insumos, alertas: insumos, total } });
});

const crear = asyncHandler(async (req, res) => {
  const insumo = insumosService.crearInsumo(req.body);
  res.status(201).json({ ok: true, message: 'Insumo creado correctamente.', data: { insumo } });
});

const actualizar = asyncHandler(async (req, res) => {
  const insumo = insumosService.actualizarInsumo(req.params.id, req.body);
  res.status(200).json({ ok: true, message: 'Insumo actualizado correctamente.', data: { insumo } });
});

const registrarMovimiento = asyncHandler(async (req, res) => {
  const resultado = insumosService.registrarMovimiento(req.params.id, req.body, req.user.id);
  res.status(201).json({
    ok: true,
    message: 'Movimiento registrado correctamente.',
    data: resultado,
  });
});

const listarMovimientos = asyncHandler(async (req, res) => {
  const movimientos = insumosService.listarMovimientos(req.params.id, { limit: req.query.limit });
  res.status(200).json({ ok: true, data: { movimientos } });
});

module.exports = {
  listar,
  alertas,
  crear,
  actualizar,
  registrarMovimiento,
  listarMovimientos,
};
