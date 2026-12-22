const { db } = require('../../config/database');

/**
 * Repositorio exclusivo del dominio Catálogo (tablas `categorias`, `productos`,
 * `extras` y `producto_extras`). Todas las consultas son parametrizadas.
 */

// ---------- Categorías ----------

const CATEGORIA_COLUMNS = 'id, nombre, orden, activa';

const listCategoriasStmt = db.prepare(`
  SELECT ${CATEGORIA_COLUMNS}
  FROM categorias
  ORDER BY orden ASC, nombre COLLATE NOCASE ASC
`);

const listCategoriasActivasStmt = db.prepare(`
  SELECT ${CATEGORIA_COLUMNS}
  FROM categorias
  WHERE activa = 1
  ORDER BY orden ASC, nombre COLLATE NOCASE ASC
`);

const findCategoriaByIdStmt = db.prepare(`
  SELECT ${CATEGORIA_COLUMNS} FROM categorias WHERE id = ? LIMIT 1
`);

const maxOrdenCategoriaStmt = db.prepare(`
  SELECT COALESCE(MAX(orden), 0) AS max_orden FROM categorias
`);

const insertCategoriaStmt = db.prepare(`
  INSERT INTO categorias (nombre, orden, activa) VALUES (?, ?, 1)
`);

const updateCategoriaStmt = db.prepare(`
  UPDATE categorias SET nombre = ?, orden = ? WHERE id = ?
`);

const updateCategoriaActivaStmt = db.prepare(`
  UPDATE categorias SET activa = ? WHERE id = ?
`);

function listCategorias({ soloActivas = false } = {}) {
  return soloActivas ? listCategoriasActivasStmt.all() : listCategoriasStmt.all();
}

function findCategoriaById(id) {
  return findCategoriaByIdStmt.get(id) || null;
}

function getMaxOrdenCategoria() {
  return maxOrdenCategoriaStmt.get().max_orden;
}

function createCategoria({ nombre, orden }) {
  const result = insertCategoriaStmt.run(nombre, orden);
  return findCategoriaById(result.lastInsertRowid);
}

function updateCategoria(id, { nombre, orden }) {
  const info = updateCategoriaStmt.run(nombre, orden, id);
  return info.changes === 0 ? null : findCategoriaById(id);
}

function setCategoriaActiva(id, activa) {
  const info = updateCategoriaActivaStmt.run(activa ? 1 : 0, id);
  return info.changes === 0 ? null : findCategoriaById(id);
}

// ---------- Extras ----------

const EXTRA_COLUMNS = 'id, nombre, precio, disponible';

const listExtrasStmt = db.prepare(`
  SELECT ${EXTRA_COLUMNS}
  FROM extras
  ORDER BY nombre COLLATE NOCASE ASC, id ASC
`);

const listExtrasDisponiblesStmt = db.prepare(`
  SELECT ${EXTRA_COLUMNS}
  FROM extras
  WHERE disponible = ?
  ORDER BY nombre COLLATE NOCASE ASC, id ASC
`);

const findExtraByIdStmt = db.prepare(`
  SELECT ${EXTRA_COLUMNS} FROM extras WHERE id = ? LIMIT 1
`);

const insertExtraStmt = db.prepare(`
  INSERT INTO extras (nombre, precio, disponible) VALUES (?, ?, 1)
`);

const updateExtraStmt = db.prepare(`
  UPDATE extras SET nombre = ?, precio = ? WHERE id = ?
`);

const updateExtraDisponibleStmt = db.prepare(`
  UPDATE extras SET disponible = ? WHERE id = ?
`);

function listExtras({ disponible = null } = {}) {
  if (disponible === null || disponible === undefined) return listExtrasStmt.all();
  return listExtrasDisponiblesStmt.all(disponible ? 1 : 0);
}

function findExtraById(id) {
  return findExtraByIdStmt.get(id) || null;
}

function createExtra({ nombre, precio }) {
  const result = insertExtraStmt.run(nombre, precio);
  return findExtraById(result.lastInsertRowid);
}

function updateExtra(id, { nombre, precio }) {
  const info = updateExtraStmt.run(nombre, precio, id);
  return info.changes === 0 ? null : findExtraById(id);
}

function setExtraDisponible(id, disponible) {
  const info = updateExtraDisponibleStmt.run(disponible ? 1 : 0, id);
  return info.changes === 0 ? null : findExtraById(id);
}

function findExtrasByIds(ids) {
  if (ids.length === 0) return [];
  const placeholders = ids.map(() => '?').join(', ');
  return db
    .prepare(`SELECT ${EXTRA_COLUMNS} FROM extras WHERE id IN (${placeholders})`)
    .all(...ids);
}

// ---------- Productos ----------

const PRODUCTO_SELECT = `
  SELECT p.id, p.categoria_id, c.nombre AS categoria_nombre,
         p.nombre, p.descripcion, p.precio, p.disponible
  FROM productos p
  JOIN categorias c ON c.id = p.categoria_id
`;

const findProductoByIdStmt = db.prepare(`${PRODUCTO_SELECT} WHERE p.id = ? LIMIT 1`);

const insertProductoStmt = db.prepare(`
  INSERT INTO productos (categoria_id, nombre, descripcion, precio, disponible)
  VALUES (?, ?, ?, ?, 1)
`);

const updateProductoStmt = db.prepare(`
  UPDATE productos
  SET categoria_id = ?, nombre = ?, descripcion = ?, precio = ?
  WHERE id = ?
`);

const updateProductoDisponibleStmt = db.prepare(`
  UPDATE productos SET disponible = ? WHERE id = ?
`);

const deleteProductoExtrasStmt = db.prepare(`
  DELETE FROM producto_extras WHERE producto_id = ?
`);

const insertProductoExtraStmt = db.prepare(`
  INSERT INTO producto_extras (producto_id, extra_id) VALUES (?, ?)
`);

/**
 * Lista productos con filtros opcionales. Los filtros se aplican con parámetros
 * (nunca se concatenan valores del usuario; solo fragmentos fijos de SQL).
 */
function listProductos({ categoriaId = null, disponible = null } = {}) {
  const conditions = [];
  const params = [];

  if (categoriaId !== null) {
    conditions.push('p.categoria_id = ?');
    params.push(categoriaId);
  }
  if (disponible !== null) {
    conditions.push('p.disponible = ?');
    params.push(disponible ? 1 : 0);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `${PRODUCTO_SELECT} ${where} ORDER BY c.orden ASC, c.nombre COLLATE NOCASE ASC, p.nombre COLLATE NOCASE ASC`;
  return db.prepare(sql).all(...params);
}

function findProductoById(id) {
  return findProductoByIdStmt.get(id) || null;
}

/**
 * Busca varios productos por id junto con el estado de su categoría.
 * `ids` debe ser una lista de enteros ya validada: solo se generan marcadores `?`.
 */
function findProductosByIds(ids) {
  if (ids.length === 0) return [];
  const placeholders = ids.map(() => '?').join(', ');
  return db
    .prepare(
      `SELECT p.id, p.categoria_id, c.nombre AS categoria_nombre, c.activa AS categoria_activa,
              p.nombre, p.descripcion, p.precio, p.disponible
       FROM productos p
       JOIN categorias c ON c.id = p.categoria_id
       WHERE p.id IN (${placeholders})`
    )
    .all(...ids);
}

function createProducto({ categoriaId, nombre, descripcion, precio }) {
  const result = insertProductoStmt.run(categoriaId, nombre, descripcion, precio);
  return findProductoById(result.lastInsertRowid);
}

function updateProducto(id, { categoriaId, nombre, descripcion, precio }) {
  const info = updateProductoStmt.run(categoriaId, nombre, descripcion, precio, id);
  return info.changes === 0 ? null : findProductoById(id);
}

function setProductoDisponible(id, disponible) {
  const info = updateProductoDisponibleStmt.run(disponible ? 1 : 0, id);
  return info.changes === 0 ? null : findProductoById(id);
}

function findExtrasAsociadosByProductoIds(productoIds) {
  if (productoIds.length === 0) return [];
  const placeholders = productoIds.map(() => '?').join(', ');
  return db
    .prepare(
      `SELECT pe.producto_id, e.id AS extra_id, e.nombre, e.precio, e.disponible
       FROM producto_extras pe
       JOIN extras e ON e.id = pe.extra_id
       WHERE pe.producto_id IN (${placeholders})
       ORDER BY e.nombre COLLATE NOCASE ASC, e.id ASC`
    )
    .all(...productoIds);
}

function replaceProductoExtras(productoId, extraIds) {
  deleteProductoExtrasStmt.run(productoId);
  for (const extraId of extraIds) {
    insertProductoExtraStmt.run(productoId, extraId);
  }
}

function runInTransaction(fn) {
  return db.transaction(fn)();
}

module.exports = {
  listCategorias,
  findCategoriaById,
  getMaxOrdenCategoria,
  createCategoria,
  updateCategoria,
  setCategoriaActiva,
  listExtras,
  findExtraById,
  createExtra,
  updateExtra,
  setExtraDisponible,
  findExtrasByIds,
  listProductos,
  findProductoById,
  findProductosByIds,
  createProducto,
  updateProducto,
  setProductoDisponible,
  findExtrasAsociadosByProductoIds,
  replaceProductoExtras,
  runInTransaction,
};
