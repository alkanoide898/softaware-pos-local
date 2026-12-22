const asyncHandler = require('../../shared/utils/asyncHandler');
const reportesService = require('./reportesService');

const resumenVentas = asyncHandler(async (req, res) => {
  const data = reportesService.obtenerResumenVentas({ fecha: req.query.fecha });
  res.status(200).json({ ok: true, data });
});

const topProductos = asyncHandler(async (req, res) => {
  const data = reportesService.obtenerTopProductos({
    desde: req.query.desde,
    hasta: req.query.hasta,
    limite: req.query.limite,
  });
  res.status(200).json({ ok: true, data });
});

const dashboard = asyncHandler(async (req, res) => {
  res.status(200).json({ ok: true, data: reportesService.obtenerDashboard(req.query) });
});

const productosExtras = asyncHandler(async (req, res) => {
  res.status(200).json({ ok: true, data: reportesService.obtenerProductosExtras(req.query) });
});

const operacion = asyncHandler(async (req, res) => {
  res.status(200).json({ ok: true, data: reportesService.obtenerOperacion(req.query) });
});

const exportarCsv = asyncHandler(async (req, res) => {
  const { filename, contenido } = reportesService.exportarCsv(req.query);
  res.status(200);
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(contenido);
});

module.exports = { resumenVentas, topProductos, dashboard, productosExtras, operacion, exportarCsv };
