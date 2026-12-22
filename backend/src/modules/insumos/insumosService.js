const AppError = require('../../shared/utils/AppError');
const { cleanString } = require('../../shared/middlewares/validateRequest');
const { normalizarNombre } = require('../../shared/utils/normalizar');
const repo = require('./insumosRepository');

const UNIDADES = ['kg', 'g', 'L', 'ml', 'unid'];
const TIPOS_MOVIMIENTO = ['entrada', 'salida', 'ajuste'];
const MAX_MOTIVO = 300;
const MAX_NOTAS_LIMIT = 500;

// ---------- Helpers de validación ----------

function parseId(value, label = 'identificador') {
  const n = Number(value);
  if (typeof value === 'boolean' || value === null || value === '' || !Number.isInteger(n) || n <= 0) {
    throw new AppError(`El ${label} indicado no es válido.`, 400, 'INVALID_ID');
  }
  return n;
}

function parseNombre(value) {
  const nombre = cleanString(value);
  if (nombre.length < 2 || nombre.length > 80) {
    throw new AppError('El nombre del insumo debe tener entre 2 y 80 caracteres.', 400, 'INVALID_NAME');
  }
  return nombre;
}

function parseUnidad(value) {
  if (typeof value !== 'string' || !UNIDADES.includes(value.trim())) {
    throw new AppError(
      `La unidad debe ser una de: ${UNIDADES.join(', ')}.`,
      400,
      'INVALID_UNIT'
    );
  }
  return value.trim();
}

function parseStock(value, fieldName) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new AppError(
      `El campo "${fieldName}" debe ser un número mayor o igual a 0.`,
      400,
      'INVALID_STOCK'
    );
  }
  return value;
}

function parseCantidadMovimiento(value, tipo) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new AppError('La cantidad debe ser un número válido.', 400, 'INVALID_QUANTITY');
  }
  if (tipo === 'ajuste') {
    if (value < 0) {
      throw new AppError(
        'La cantidad del ajuste debe ser un número mayor o igual a 0.',
        400,
        'INVALID_QUANTITY'
      );
    }
  } else if (value <= 0) {
    throw new AppError(
      `La cantidad de una ${tipo} debe ser un número mayor a 0.`,
      400,
      'INVALID_QUANTITY'
    );
  }
  return value;
}

function parseMotivo(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    throw new AppError('El motivo debe ser texto.', 400, 'INVALID_REASON');
  }
  const motivo = value.trim();
  if (motivo.length > MAX_MOTIVO) {
    throw new AppError(`El motivo no puede superar los ${MAX_MOTIVO} caracteres.`, 400, 'INVALID_REASON');
  }
  return motivo;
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

function parseSoloBajo(value) {
  if (value === undefined || value === '' || value === 'false' || value === '0') return false;
  if (value === 'true' || value === '1') return true;
  throw new AppError('El filtro "solo_bajo" debe ser true o false.', 400, 'INVALID_FILTER');
}

function parseLimit(value) {
  if (value === undefined || value === '') return 100;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > MAX_NOTAS_LIMIT) {
    throw new AppError(
      `El límite debe ser un entero entre 1 y ${MAX_NOTAS_LIMIT}.`,
      400,
      'INVALID_FILTER'
    );
  }
  return n;
}

function toInsumoDTO(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    unidad: row.unidad,
    stock_actual: row.stock_actual,
    stock_minimo: row.stock_minimo,
    activo: Boolean(row.activo),
    actualizado_en: row.actualizado_en,
    stock_bajo: row.stock_actual <= row.stock_minimo,
  };
}

function toMovimientoDTO(row) {
  return {
    id: row.id,
    insumo_id: row.insumo_id,
    tipo: row.tipo,
    cantidad: row.cantidad,
    motivo: row.motivo,
    usuario_id: row.usuario_id,
    usuario_nombre: row.usuario_nombre || null,
    creado_en: row.creado_en,
  };
}

function ensureInsumoExists(id) {
  const insumo = repo.findInsumoById(id);
  if (!insumo) {
    throw new AppError('El insumo indicado no existe.', 404, 'INSUMO_NOT_FOUND');
  }
  return insumo;
}

function ensureNombreLibre(nombre, ignoreId = null) {
  const objetivo = normalizarNombre(nombre);
  const existente = repo
    .listInsumos()
    .find((item) => item.id !== ignoreId && normalizarNombre(item.nombre) === objetivo);
  if (existente) {
    throw new AppError(`Ya existe un insumo llamado "${existente.nombre}".`, 409, 'INSUMO_NAME_TAKEN');
  }
}

// ---------- Casos de uso ----------

function listarInsumos({ solo_bajo: soloBajo } = {}) {
  const soloLosBajos = parseSoloBajo(soloBajo);
  const insumos = repo.listInsumos().map(toInsumoDTO);
  return soloLosBajos ? insumos.filter((i) => i.stock_bajo) : insumos;
}

function listarAlertas() {
  const alertas = repo
    .listInsumos()
    .map(toInsumoDTO)
    .filter((i) => i.activo && i.stock_actual <= i.stock_minimo);
  return { insumos: alertas, total: alertas.length };
}

function obtenerInsumo(id) {
  const insumoId = parseId(id, 'identificador del insumo');
  return toInsumoDTO(ensureInsumoExists(insumoId));
}

function crearInsumo({ nombre, unidad, stock_actual, stock_minimo } = {}) {
  const cleanNombre = parseNombre(nombre);
  const cleanUnidad = parseUnidad(unidad);
  const stockActual =
    stock_actual === undefined || stock_actual === null ? 0 : parseStock(stock_actual, 'stock_actual');
  const stockMinimo =
    stock_minimo === undefined || stock_minimo === null ? 0 : parseStock(stock_minimo, 'stock_minimo');
  ensureNombreLibre(cleanNombre);

  const row = repo.createInsumo({
    nombre: cleanNombre,
    unidad: cleanUnidad,
    stockActual,
    stockMinimo,
  });
  return toInsumoDTO(row);
}

function actualizarInsumo(id, body = {}) {
  const insumoId = parseId(id, 'identificador del insumo');
  const actual = ensureInsumoExists(insumoId);

  const nombre = body.nombre === undefined ? actual.nombre : parseNombre(body.nombre);
  const unidad = body.unidad === undefined ? actual.unidad : parseUnidad(body.unidad);
  const stockMinimo =
    body.stock_minimo === undefined
      ? actual.stock_minimo
      : parseStock(body.stock_minimo, 'stock_minimo');
  const activo =
    body.activo === undefined ? Boolean(actual.activo) : parseBooleanStrict(body.activo, 'activo');

  ensureNombreLibre(nombre, insumoId);

  const row = repo.updateInsumo(insumoId, { nombre, unidad, stockMinimo, activo });
  if (!row) {
    throw new AppError('El insumo indicado no existe.', 404, 'INSUMO_NOT_FOUND');
  }
  return toInsumoDTO(row);
}

function registrarMovimiento(id, { tipo, cantidad, motivo } = {}, usuarioId) {
  const insumoId = parseId(id, 'identificador del insumo');
  if (typeof tipo !== 'string' || !TIPOS_MOVIMIENTO.includes(tipo)) {
    throw new AppError(
      `El tipo de movimiento debe ser uno de: ${TIPOS_MOVIMIENTO.join(', ')}.`,
      400,
      'INVALID_MOVEMENT_TYPE'
    );
  }
  const cleanCantidad = parseCantidadMovimiento(cantidad, tipo);
  const cleanMotivo = parseMotivo(motivo);
  const cleanUsuarioId = parseId(usuarioId, 'usuario');

  return repo.runInTransactionImmediate(() => {
    const insumo = repo.findInsumoById(insumoId);
    if (!insumo) {
      throw new AppError('El insumo indicado no existe.', 404, 'INSUMO_NOT_FOUND');
    }
    if (!insumo.activo) {
      throw new AppError('No se pueden registrar movimientos de un insumo inactivo.', 409, 'INSUMO_INACTIVO');
    }

    let nuevoStock;
    if (tipo === 'entrada') {
      nuevoStock = insumo.stock_actual + cleanCantidad;
    } else if (tipo === 'salida') {
      nuevoStock = insumo.stock_actual - cleanCantidad;
      if (nuevoStock < 0) {
        throw new AppError(
          `Stock insuficiente: hay ${insumo.stock_actual} ${insumo.unidad} disponibles.`,
          409,
          'STOCK_INSUFICIENTE'
        );
      }
    } else {
      // Ajuste: fija el stock actual al conteo real indicado
      nuevoStock = cleanCantidad;
    }

    repo.updateStock(insumoId, nuevoStock);
    const movimientoId = repo.insertMovimiento({
      insumoId,
      tipo,
      cantidad: cleanCantidad,
      motivo: cleanMotivo,
      usuarioId: cleanUsuarioId,
    });

    const actualizado = repo.findInsumoById(insumoId);
    const movimiento = repo.findMovimientoById(movimientoId);
    return {
      insumo: toInsumoDTO(actualizado),
      movimiento: toMovimientoDTO(movimiento),
    };
  });
}

function listarMovimientos(id, { limit } = {}) {
  const insumoId = parseId(id, 'identificador del insumo');
  ensureInsumoExists(insumoId);
  const limite = parseLimit(limit);
  const movimientos = repo.listMovimientosByInsumo(insumoId, limite).map(toMovimientoDTO);
  return movimientos;
}

module.exports = {
  UNIDADES,
  TIPOS_MOVIMIENTO,
  listarInsumos,
  listarAlertas,
  obtenerInsumo,
  crearInsumo,
  actualizarInsumo,
  registrarMovimiento,
  listarMovimientos,
};
