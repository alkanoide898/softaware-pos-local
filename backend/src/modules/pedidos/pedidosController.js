const asyncHandler = require('../../shared/utils/asyncHandler');
const pedidosService = require('./pedidosService');

const crear = asyncHandler(async (req, res) => {
  const pedido = pedidosService.crearPedido(req.body);
  res.status(201).json({
    ok: true,
    message: `Pedido #${pedido.numero_orden} creado correctamente.`,
    data: { pedido },
  });
});

const listar = asyncHandler(async (req, res) => {
  const pedidos = pedidosService.listarPedidos(req.query);
  res.status(200).json({ ok: true, data: { pedidos } });
});

const listarCocina = asyncHandler(async (_req, res) => {
  const pedidos = pedidosService.listarPedidosCocina();
  res.status(200).json({ ok: true, data: { pedidos } });
});

const obtener = asyncHandler(async (req, res) => {
  const pedido = pedidosService.obtenerPedido(req.params.id);
  res.status(200).json({ ok: true, data: { pedido } });
});

const cambiarEstado = asyncHandler(async (req, res) => {
  const pedido = pedidosService.cambiarEstado(req.params.id, req.body.estado, req.user.rol);
  res.status(200).json({
    ok: true,
    message: `Pedido #${pedido.numero_orden} actualizado.`,
    data: { pedido },
  });
});

const actualizarPago = asyncHandler(async (req, res) => {
  const pedido = pedidosService.actualizarPago(req.params.id, req.body);
  res.status(200).json({
    ok: true,
    message: `Pago del pedido #${pedido.numero_orden} actualizado.`,
    data: { pedido },
  });
});

module.exports = { crear, listar, listarCocina, obtener, cambiarEstado, actualizarPago };
