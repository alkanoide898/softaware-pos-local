const asyncHandler = require('../../shared/utils/asyncHandler');
const catalogoService = require('./catalogoService');

// ---------- Categorías ----------

const listCategorias = asyncHandler(async (req, res) => {
  const categorias = catalogoService.listCategorias({ soloActivas: req.query.activas === 'true' });
  res.status(200).json({ ok: true, data: { categorias } });
});

const createCategoria = asyncHandler(async (req, res) => {
  const categoria = catalogoService.createCategoria(req.body);
  res.status(201).json({ ok: true, message: 'Categoría creada correctamente.', data: { categoria } });
});

const updateCategoria = asyncHandler(async (req, res) => {
  const categoria = catalogoService.updateCategoria(req.params.id, req.body);
  res.status(200).json({ ok: true, message: 'Categoría actualizada correctamente.', data: { categoria } });
});

const setCategoriaActiva = asyncHandler(async (req, res) => {
  const categoria = catalogoService.setCategoriaActiva(req.params.id, req.body.activa);
  res.status(200).json({
    ok: true,
    message: categoria.activa ? 'Categoría activada.' : 'Categoría desactivada.',
    data: { categoria },
  });
});

// ---------- Extras ----------

const listExtras = asyncHandler(async (req, res) => {
  const extras = catalogoService.listExtras({ disponible: req.query.disponible });
  res.status(200).json({ ok: true, data: { extras } });
});

const createExtra = asyncHandler(async (req, res) => {
  const extra = catalogoService.createExtra(req.body);
  res.status(201).json({ ok: true, message: 'Extra creado correctamente.', data: { extra } });
});

const updateExtra = asyncHandler(async (req, res) => {
  const extra = catalogoService.updateExtra(req.params.id, req.body);
  res.status(200).json({ ok: true, message: 'Extra actualizado correctamente.', data: { extra } });
});

const setExtraDisponibilidad = asyncHandler(async (req, res) => {
  const extra = catalogoService.setExtraDisponibilidad(req.params.id, req.body.disponible);
  res.status(200).json({
    ok: true,
    message: extra.disponible ? 'Extra marcado como disponible.' : 'Extra marcado como agotado.',
    data: { extra },
  });
});

// ---------- Productos ----------

const listProductos = asyncHandler(async (req, res) => {
  const productos = catalogoService.listProductos({
    categoriaId: req.query.categoria_id,
    disponible: req.query.disponible,
  });
  res.status(200).json({ ok: true, data: { productos } });
});

const getProducto = asyncHandler(async (req, res) => {
  const producto = catalogoService.getProducto(req.params.id);
  res.status(200).json({ ok: true, data: { producto } });
});

const createProducto = asyncHandler(async (req, res) => {
  const producto = catalogoService.createProducto(req.body);
  res.status(201).json({ ok: true, message: 'Producto creado correctamente.', data: { producto } });
});

const updateProducto = asyncHandler(async (req, res) => {
  const producto = catalogoService.updateProducto(req.params.id, req.body);
  res.status(200).json({ ok: true, message: 'Producto actualizado correctamente.', data: { producto } });
});

const setProductoExtras = asyncHandler(async (req, res) => {
  const producto = catalogoService.setProductoExtras(req.params.id, req.body.extra_ids);
  res.status(200).json({
    ok: true,
    message: 'Extras del producto actualizados correctamente.',
    data: { producto },
  });
});

const setProductoDisponibilidad = asyncHandler(async (req, res) => {
  const producto = catalogoService.setProductoDisponibilidad(req.params.id, req.body.disponible);
  res.status(200).json({
    ok: true,
    message: producto.disponible ? 'Producto marcado como disponible.' : 'Producto marcado como agotado.',
    data: { producto },
  });
});

module.exports = {
  listCategorias,
  createCategoria,
  updateCategoria,
  setCategoriaActiva,
  listExtras,
  createExtra,
  updateExtra,
  setExtraDisponibilidad,
  listProductos,
  getProducto,
  createProducto,
  updateProducto,
  setProductoExtras,
  setProductoDisponibilidad,
};
