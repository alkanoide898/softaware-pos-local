import { apiRequest } from '../../shared/utils/apiClient';

/**
 * Servicio HTTP exclusivo del dominio Catálogo en el frontend.
 * Los componentes React nunca llaman a fetch directamente.
 */

// ---------- Categorías ----------

export async function listCategorias() {
  const response = await apiRequest('/catalogo/categorias');
  return response.data.categorias;
}

export async function createCategoria({ nombre, orden }) {
  const response = await apiRequest('/catalogo/categorias', {
    method: 'POST',
    body: { nombre, orden },
  });
  return response.data.categoria;
}

export async function updateCategoria(id, { nombre, orden }) {
  const response = await apiRequest(`/catalogo/categorias/${id}`, {
    method: 'PUT',
    body: { nombre, orden },
  });
  return response.data.categoria;
}

export async function setCategoriaActiva(id, activa) {
  const response = await apiRequest(`/catalogo/categorias/${id}/estado`, {
    method: 'PATCH',
    body: { activa },
  });
  return response.data.categoria;
}

// ---------- Extras ----------

export async function listExtras() {
  const response = await apiRequest('/catalogo/extras');
  return response.data.extras;
}

export async function createExtra({ nombre, precio }) {
  const response = await apiRequest('/catalogo/extras', {
    method: 'POST',
    body: { nombre, precio },
  });
  return response.data.extra;
}

export async function updateExtra(id, { nombre, precio }) {
  const response = await apiRequest(`/catalogo/extras/${id}`, {
    method: 'PUT',
    body: { nombre, precio },
  });
  return response.data.extra;
}

export async function setExtraDisponibilidad(id, disponible) {
  const response = await apiRequest(`/catalogo/extras/${id}/disponibilidad`, {
    method: 'PATCH',
    body: { disponible },
  });
  return response.data.extra;
}

// ---------- Productos ----------

export async function listProductos({ categoriaId, disponible } = {}) {
  const params = new URLSearchParams();
  if (categoriaId) params.set('categoria_id', String(categoriaId));
  if (typeof disponible === 'boolean') params.set('disponible', String(disponible));
  const query = params.toString();
  const response = await apiRequest(`/catalogo/productos${query ? `?${query}` : ''}`);
  return response.data.productos;
}

export async function createProducto({ categoria_id, nombre, descripcion, precio, extra_ids }) {
  const response = await apiRequest('/catalogo/productos', {
    method: 'POST',
    body: { categoria_id, nombre, descripcion, precio, extra_ids },
  });
  return response.data.producto;
}

export async function updateProducto(id, { categoria_id, nombre, descripcion, precio, extra_ids }) {
  const response = await apiRequest(`/catalogo/productos/${id}`, {
    method: 'PUT',
    body: { categoria_id, nombre, descripcion, precio, extra_ids },
  });
  return response.data.producto;
}

export async function setProductoExtras(id, extra_ids) {
  const response = await apiRequest(`/catalogo/productos/${id}/extras`, {
    method: 'PUT',
    body: { extra_ids },
  });
  return response.data.producto;
}

export async function setProductoDisponibilidad(id, disponible) {
  const response = await apiRequest(`/catalogo/productos/${id}/disponibilidad`, {
    method: 'PATCH',
    body: { disponible },
  });
  return response.data.producto;
}
