const asyncHandler = require('../../shared/utils/asyncHandler');
const cajaService = require('./cajaService');

const actual = asyncHandler(async (_req, res) => {
  const turno = cajaService.obtenerTurnoActual();
  res.status(200).json({ ok: true, data: { turno } });
});

const abrir = asyncHandler(async (req, res) => {
  const turno = cajaService.abrirTurno(req.body, req.user.id);
  res.status(201).json({ ok: true, message: 'Turno de caja abierto.', data: { turno } });
});

const registrarMovimiento = asyncHandler(async (req, res) => {
  const data = cajaService.registrarMovimiento(req.body, req.user.id);
  res.status(201).json({ ok: true, message: 'Movimiento registrado correctamente.', data });
});

const cerrar = asyncHandler(async (req, res) => {
  const turno = cajaService.cerrarTurno(req.body, req.user.id);
  res.status(200).json({ ok: true, message: 'Turno de caja cerrado.', data: { turno } });
});

const historial = asyncHandler(async (req, res) => {
  const turnos = cajaService.listarHistorial({ limit: req.query.limit });
  res.status(200).json({ ok: true, data: { turnos } });
});

module.exports = { actual, abrir, registrarMovimiento, cerrar, historial };
