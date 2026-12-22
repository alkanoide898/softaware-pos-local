const AppError = require('../../shared/utils/AppError');
const { cleanString } = require('../../shared/middlewares/validateRequest');
const { normalizarNombre } = require('../../shared/utils/normalizar');
const repo = require('./catalogoRepository');

const MAX_PRECIO = 10000000; // Tope de sensatez para evitar errores de tipeo (CLP)
const MAX_ORDEN = 9999;

// ---------- Helpers de validación ----------

function parseId(value, label = 'identificador') {
  const n = Number(value);
  if (typeof value === 'boolean' || value === null || value === '' || !Number.isInteger(n) || n <= 0) {
    throw new AppError(`El ${label} indicado no es válido.`, 400, 'INVALID_ID');
  }
  return n;
}

function parseNombre(value, label) {
  const nombre = cleanString(value);
  if (nombre.length < 2 || nombre.length > 80) {
    throw new AppError(`El nombre ${label} debe tener entre 2 y 80 caracteres.`, 400, 'INVALID_NAME');
  }
  return nombre;
}

function parseOrden(value) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > MAX_ORDEN) {
    throw new AppError(
      `El orden debe ser un número entero entre 0 y ${MAX_ORDEN}.`,
      400,
      'INVALID_ORDER'
    );
  }
  return value;
}

/** CLP sin decimales: solo número entero >= 0 (se rechazan strings, decimales y negativos). */
function parsePrecio(value) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > MAX_PRECIO) {
    throw new AppError(
      'El precio debe ser un número entero mayor o igual a 0 (pesos chilenos, sin decimales).',
      400,
      'INVALID_PRICE'
    );
  }
  return value;
}

function parseDescripcion(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    throw new AppError('La descripción debe ser texto.', 400, 'INVALID_DESCRIPTION');
  }
  const descripcion = value.trim();
  if (descripcion.length > 300) {
    throw new AppError('La descripción no puede superar los 300 caracteres.', 400, 'INVALID_DESCRIPTION');
  }
  return descripcion;
}

function parseBooleanStrict(value, fieldName) {
  if (typeof value !== 'boolean') {
    throw new AppError(
      `El campo "${fieldName}" es obligatorio y debe ser verdadero o falso.`,
      400,
      'INVALID_BOOLEAN'
    );
  }
  return value;
}

/** Parsea filtros de querystring: acepta true/false/1/0; vacío = sin filtro. */
function parseBooleanQuery(value, fieldName) {
  if (value === undefined || value === '') return null;
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0') return false;
  throw new AppError(`El filtro "${fieldName}" debe ser true o false.`, 400, 'INVALID_FILTER');
}

function parseExtraIds(value) {
  if (!Array.isArray(value)) {
    throw new AppError('El campo "extra_ids" debe ser una lista de identificadores de extras.', 400, 'INVALID_EXTRA_IDS');
  }
  const ids = [];
  for (const raw of value) {
    if (typeof raw !== 'number' || !Number.isInteger(raw) || raw <= 0) {
      throw new AppError('Cada extra_id debe ser un número entero positivo.', 400, 'INVALID_EXTRA_ITEM');
    }
    if (!ids.includes(raw)) ids.push(raw);
  }
  return ids;
}

function toCategoriaDTO(row) {
  return { id: row.id, nombre: row.nombre, orden: row.orden, activa: Boolean(row.activa) };
}

function toExtraDTO(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    precio: row.precio,
    disponible: Boolean(row.disponible),
  };
}

function toProductoDTO(row) {
  return {
    id: row.id,
    categoria_id: row.categoria_id,
    categoria_nombre: row.categoria_nombre,
    nombre: row.nombre,
    descripcion: row.descripcion,
    precio: row.precio,
    disponible: Boolean(row.disponible),
  };
}

/** Construye un Map producto_id -> lista de extras asociados (DTO) con una sola consulta. */
function obtenerExtrasPorProductoMap(productoIds) {
  const map = new Map();
  if (productoIds.length === 0) return map;
  const rows = repo.findExtrasAsociadosByProductoIds(productoIds);
  for (const row of rows) {
    if (!map.has(row.producto_id)) map.set(row.producto_id, []);
    map.get(row.producto_id).push(
      toExtraDTO({ id: row.extra_id, nombre: row.nombre, precio: row.precio, disponible: row.disponible })
    );
  }
  return map;
}

function toProductoConExtrasDTO(row, extrasPorProducto) {
  const extras = extrasPorProducto.get(row.id) || [];
  return {
    ...toProductoDTO(row),
    extras,
    extra_ids: extras.map((e) => e.id),
  };
}

function ensureCategoriaExists(id) {
  const categoria = repo.findCategoriaById(id);
  if (!categoria) {
    throw new AppError('La categoría indicada no existe.', 404, 'CATEGORY_NOT_FOUND');
  }
  return categoria;
}

function ensureNombreCategoriaLibre(nombre, ignoreId = null) {
  const objetivo = normalizarNombre(nombre);
  const existente = repo
    .listCategorias()
    .find((c) => c.id !== ignoreId && normalizarNombre(c.nombre) === objetivo);
  if (existente) {
    throw new AppError(`Ya existe una categoría llamada "${existente.nombre}".`, 409, 'CATEGORY_NAME_TAKEN');
  }
}

function ensureExtraExists(id) {
  const extra = repo.findExtraById(id);
  if (!extra) {
    throw new AppError('El extra indicado no existe.', 404, 'EXTRA_NOT_FOUND');
  }
  return extra;
}

function ensureNombreExtraLibre(nombre, ignoreId = null) {
  const objetivo = normalizarNombre(nombre);
  const existente = repo
    .listExtras()
    .find((e) => e.id !== ignoreId && normalizarNombre(e.nombre) === objetivo);
  if (existente) {
    throw new AppError(`Ya existe un extra llamado "${existente.nombre}".`, 409, 'EXTRA_NAME_TAKEN');
  }
}

function ensureExtrasExisten(extraIds) {
  if (extraIds.length === 0) return;
  const encontrados = new Map(repo.findExtrasByIds(extraIds).map((e) => [e.id, e]));
  for (const id of extraIds) {
    if (!encontrados.has(id)) {
      throw new AppError(`El extra #${id} no existe.`, 404, 'EXTRA_NOT_FOUND');
    }
  }
}

// ---------- Categorías ----------

function listCategorias({ soloActivas } = {}) {
  return repo.listCategorias({ soloActivas: Boolean(soloActivas) }).map(toCategoriaDTO);
}

function createCategoria({ nombre, orden }) {
  const cleanNombre = parseNombre(nombre, 'de la categoría');
  const cleanOrden = orden === undefined || orden === null ? repo.getMaxOrdenCategoria() + 1 : parseOrden(orden);
  ensureNombreCategoriaLibre(cleanNombre);
  return toCategoriaDTO(repo.createCategoria({ nombre: cleanNombre, orden: cleanOrden }));
}

function updateCategoria(id, { nombre, orden }) {
  const categoriaId = parseId(id, 'identificador de la categoría');
  const actual = ensureCategoriaExists(categoriaId);
  const cleanNombre = parseNombre(nombre, 'de la categoría');
  const cleanOrden = orden === undefined || orden === null ? actual.orden : parseOrden(orden);
  ensureNombreCategoriaLibre(cleanNombre, categoriaId);
  return toCategoriaDTO(repo.updateCategoria(categoriaId, { nombre: cleanNombre, orden: cleanOrden }));
}

function setCategoriaActiva(id, activa) {
  const categoriaId = parseId(id, 'identificador de la categoría');
  const flag = parseBooleanStrict(activa, 'activa');
  ensureCategoriaExists(categoriaId);
  return toCategoriaDTO(repo.setCategoriaActiva(categoriaId, flag));
}

// ---------- Extras ----------

function listExtras({ disponible } = {}) {
  const dispFilter = parseBooleanQuery(disponible, 'disponible');
  return repo.listExtras({ disponible: dispFilter }).map(toExtraDTO);
}

function getExtra(id) {
  const extraId = parseId(id, 'identificador del extra');
  return toExtraDTO(ensureExtraExists(extraId));
}

function createExtra({ nombre, precio }) {
  const cleanNombre = parseNombre(nombre, 'del extra');
  const cleanPrecio = parsePrecio(precio);
  ensureNombreExtraLibre(cleanNombre);
  return toExtraDTO(repo.createExtra({ nombre: cleanNombre, precio: cleanPrecio }));
}

function updateExtra(id, { nombre, precio }) {
  const extraId = parseId(id, 'identificador del extra');
  ensureExtraExists(extraId);
  const cleanNombre = parseNombre(nombre, 'del extra');
  const cleanPrecio = parsePrecio(precio);
  ensureNombreExtraLibre(cleanNombre, extraId);
  return toExtraDTO(repo.updateExtra(extraId, { nombre: cleanNombre, precio: cleanPrecio }));
}

function setExtraDisponibilidad(id, disponible) {
  const extraId = parseId(id, 'identificador del extra');
  const flag = parseBooleanStrict(disponible, 'disponible');
  ensureExtraExists(extraId);
  return toExtraDTO(repo.setExtraDisponible(extraId, flag));
}

/** Público para pedidos: devuelve los extras existentes entre los ids indicados. */
function getExtrasPorIds(ids) {
  const uniqueIds = [...new Set(ids.map((id) => parseId(id, 'identificador del extra')))];
  return repo.findExtrasByIds(uniqueIds).map(toExtraDTO);
}

/** Público para pedidos: asociaciones extra-producto con disponibilidad actual del extra. */
function getExtrasPorProductoIds(productoIds) {
  const uniqueIds = [...new Set(productoIds.map((id) => parseId(id, 'identificador del producto')))];
  return repo.findExtrasAsociadosByProductoIds(uniqueIds).map((row) => ({
    producto_id: row.producto_id,
    id: row.extra_id,
    nombre: row.nombre,
    precio: row.precio,
    disponible: Boolean(row.disponible),
  }));
}

// ---------- Productos ----------

function listProductos({ categoriaId, disponible } = {}) {
  const catFilter =
    categoriaId === undefined || categoriaId === '' ? null : parseId(categoriaId, 'filtro de categoría');
  const dispFilter = parseBooleanQuery(disponible, 'disponible');
  const rows = repo.listProductos({ categoriaId: catFilter, disponible: dispFilter });
  const extrasPorProducto = obtenerExtrasPorProductoMap(rows.map((r) => r.id));
  return rows.map((row) => toProductoConExtrasDTO(row, extrasPorProducto));
}

function getProducto(id) {
  const productoId = parseId(id, 'identificador del producto');
  const producto = repo.findProductoById(productoId);
  if (!producto) {
    throw new AppError('El producto indicado no existe.', 404, 'PRODUCT_NOT_FOUND');
  }
  const extrasPorProducto = obtenerExtrasPorProductoMap([productoId]);
  return toProductoConExtrasDTO(producto, extrasPorProducto);
}

/**
 * Función pública para otros módulos (ej: pedidos): devuelve los productos existentes
 * entre los ids indicados, con el estado de disponibilidad y de su categoría.
 * Los ids inexistentes simplemente no aparecen en el resultado.
 */
function getProductosPorIds(ids) {
  const uniqueIds = [...new Set(ids.map((id) => parseId(id, 'identificador del producto')))];
  return repo.findProductosByIds(uniqueIds).map((row) => ({
    ...toProductoDTO(row),
    categoria_activa: Boolean(row.categoria_activa),
  }));
}

function createProducto({ categoria_id, nombre, descripcion, precio, extra_ids }) {
  const categoriaId = parseId(categoria_id, 'identificador de la categoría');
  const data = {
    categoriaId,
    nombre: parseNombre(nombre, 'del producto'),
    descripcion: parseDescripcion(descripcion),
    precio: parsePrecio(precio),
  };
  const extraIds = extra_ids === undefined ? null : parseExtraIds(extra_ids);
  ensureCategoriaExists(categoriaId);
  if (extraIds) ensureExtrasExisten(extraIds);

  const row = repo.runInTransaction(() => {
    const created = repo.createProducto(data);
    if (extraIds) repo.replaceProductoExtras(created.id, extraIds);
    return created;
  });
  const extrasPorProducto = obtenerExtrasPorProductoMap([row.id]);
  return toProductoConExtrasDTO(row, extrasPorProducto);
}

function updateProducto(id, { categoria_id, nombre, descripcion, precio, extra_ids }) {
  const productoId = parseId(id, 'identificador del producto');
  if (!repo.findProductoById(productoId)) {
    throw new AppError('El producto indicado no existe.', 404, 'PRODUCT_NOT_FOUND');
  }
  const categoriaId = parseId(categoria_id, 'identificador de la categoría');
  const data = {
    categoriaId,
    nombre: parseNombre(nombre, 'del producto'),
    descripcion: parseDescripcion(descripcion),
    precio: parsePrecio(precio),
  };
  const extraIds = extra_ids === undefined ? null : parseExtraIds(extra_ids);
  ensureCategoriaExists(categoriaId);
  if (extraIds) ensureExtrasExisten(extraIds);

  const row = repo.runInTransaction(() => {
    const updated = repo.updateProducto(productoId, data);
    if (extraIds) repo.replaceProductoExtras(productoId, extraIds);
    return updated;
  });
  const extrasPorProducto = obtenerExtrasPorProductoMap([productoId]);
  return toProductoConExtrasDTO(row, extrasPorProducto);
}

function setProductoExtras(id, extra_ids) {
  const productoId = parseId(id, 'identificador del producto');
  if (!repo.findProductoById(productoId)) {
    throw new AppError('El producto indicado no existe.', 404, 'PRODUCT_NOT_FOUND');
  }
  const extraIds = parseExtraIds(extra_ids);
  ensureExtrasExisten(extraIds);
  repo.runInTransaction(() => {
    repo.replaceProductoExtras(productoId, extraIds);
  });
  return getProducto(productoId);
}

function setProductoDisponibilidad(id, disponible) {
  const productoId = parseId(id, 'identificador del producto');
  const flag = parseBooleanStrict(disponible, 'disponible');
  if (!repo.findProductoById(productoId)) {
    throw new AppError('El producto indicado no existe.', 404, 'PRODUCT_NOT_FOUND');
  }
  const row = repo.setProductoDisponible(productoId, flag);
  const extrasPorProducto = obtenerExtrasPorProductoMap([productoId]);
  return toProductoConExtrasDTO(row, extrasPorProducto);
}

module.exports = {
  listCategorias,
  createCategoria,
  updateCategoria,
  setCategoriaActiva,
  listExtras,
  getExtra,
  createExtra,
  updateExtra,
  setExtraDisponibilidad,
  getExtrasPorIds,
  getExtrasPorProductoIds,
  listProductos,
  getProducto,
  getProductosPorIds,
  createProducto,
  updateProducto,
  setProductoExtras,
  setProductoDisponibilidad,
};
