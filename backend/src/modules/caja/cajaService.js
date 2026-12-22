const AppError = require('../../shared/utils/AppError');
// Aislamiento entre módulos: solo interfaces públicas de `pedidos`
const { pedidosService } = require('../pedidos');
const repo = require('./cajaRepository');

const TIPOS_MOVIMIENTO = ['ingreso', 'egreso'];
const MAX_MONTO = 1000000000;
const MAX_HISTORIAL = 200;

function badRequest(message, code = 'VALIDATION_ERROR') {
  return new AppError(message, 400, code);
}

function parseEntero(value, label, { min }) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > MAX_MONTO) {
    throw badRequest(
      `${label} debe ser un número entero ${min === 0 ? 'mayor o igual a 0' : 'mayor a 0'}.`,
      'INVALID_AMOUNT'
    );
  }
  return value;
}

function optionalText(value, label, maxLength) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw badRequest(`${label} debe ser texto.`);
  const text = value.trim();
  if (text.length > maxLength) throw badRequest(`${label} no puede superar los ${maxLength} caracteres.`);
  return text;
}

/** Totales en vivo: monto_inicial + ventas efectivo desde apertura + ingresos - egresos. */
function calcularTotales(turno) {
  // El corte por id evita contar pedidos anteriores a la apertura aunque compartan el mismo segundo
  const ventas = pedidosService.obtenerVentasEfectivoDesde(
    turno.abierto_en,
    turno.pedido_corte_id || 0
  );
  const { ingresos, egresos } = repo.sumMovimientos(turno.id);
  return {
    total_ventas_efectivo: ventas,
    total_ingresos: ingresos,
    total_egresos: egresos,
    efectivo_esperado: turno.monto_inicial + ventas + ingresos - egresos,
  };
}

function toTurnoDTO(turno, totales = null) {
  // `pedido_corte_id` es un dato interno de cálculo: no se expone en la API
  const { pedido_corte_id: _pedidoCorteId, ...publicTurno } = turno;
  return { ...publicTurno, ...(totales || {}) };
}

function obtenerTurnoActual() {
  const turno = repo.findTurnoAbierto();
  if (!turno) return null;
  return toTurnoDTO(turno, calcularTotales(turno));
}

function abrirTurno(body, usuarioId) {
  const montoInicial = parseEntero(body && body.monto_inicial, 'El monto inicial', { min: 0 });
  const observaciones = optionalText(body.observaciones, 'Las observaciones', 500);

  const turnoId = repo.runInTransaction(() => {
    if (repo.findTurnoAbierto()) {
      throw new AppError('Ya existe un turno de caja abierto.', 409, 'SHIFT_ALREADY_OPEN');
    }
    // Corte dentro de la misma transacción: los pedidos creados después tendrán id > corte
    const pedidoCorteId = pedidosService.obtenerMaxPedidoId();
    return repo.insertTurno({
      usuarioId,
      montoInicial,
      observaciones,
      abiertoEn: repo.getAhoraLocal(),
      pedidoCorteId,
    });
  });

  const turno = repo.findTurnoById(turnoId);
  return toTurnoDTO(turno, calcularTotales(turno));
}

function registrarMovimiento(body, usuarioId) {
  const tipo = body && body.tipo;
  if (!TIPOS_MOVIMIENTO.includes(tipo)) {
    throw badRequest(`El tipo debe ser uno de: ${TIPOS_MOVIMIENTO.join(', ')}.`, 'INVALID_MOVEMENT_TYPE');
  }
  const monto = parseEntero(body.monto, 'El monto', { min: 1 });
  const motivo = optionalText(body.motivo, 'El motivo', 200);
  if (!motivo) throw badRequest('El motivo es obligatorio.', 'MISSING_REASON');

  return repo.runInTransaction(() => {
    const turno = repo.findTurnoAbierto();
    if (!turno) throw new AppError('No hay un turno de caja abierto.', 409, 'NO_OPEN_SHIFT');

    // Un egreso no puede superar el efectivo disponible en caja
    if (tipo === 'egreso') {
      const disponible = calcularTotales(turno).efectivo_esperado;
      if (monto > disponible) {
        throw new AppError(
          `El egreso (${monto}) supera el efectivo disponible en caja (${disponible}).`,
          409,
          'INSUFFICIENT_CASH'
        );
      }
    }

    const movimiento = repo.insertMovimiento({
      turnoId: turno.id,
      usuarioId,
      tipo,
      monto,
      motivo,
      creadoEn: repo.getAhoraLocal(),
    });
    return { movimiento, turno: toTurnoDTO(turno, calcularTotales(turno)) };
  });
}

function cerrarTurno(body, usuarioId) {
  const efectivoContado = parseEntero(body && body.efectivo_contado, 'El efectivo contado', { min: 0 });
  const observaciones = optionalText(body.observaciones, 'Las observaciones', 500);

  const turnoId = repo.runInTransaction(() => {
    const turno = repo.findTurnoAbierto();
    if (!turno) throw new AppError('No hay un turno de caja abierto.', 409, 'NO_OPEN_SHIFT');

    const totales = calcularTotales(turno);
    const cambios = repo.cerrarTurno(turno.id, {
      usuarioCierreId: usuarioId,
      totalVentasEfectivo: totales.total_ventas_efectivo,
      totalIngresos: totales.total_ingresos,
      totalEgresos: totales.total_egresos,
      efectivoEsperado: totales.efectivo_esperado,
      efectivoContado,
      diferencia: efectivoContado - totales.efectivo_esperado,
      observaciones: observaciones || turno.observaciones,
      cerradoEn: repo.getAhoraLocal(),
    });
    if (cambios !== 1) throw new AppError('El turno ya fue cerrado.', 409, 'SHIFT_ALREADY_CLOSED');
    return turno.id;
  });

  return toTurnoDTO(repo.findTurnoById(turnoId));
}

function listarHistorial({ limit } = {}) {
  let n = 50;
  if (limit !== undefined && limit !== '') {
    n = Number(limit);
    if (!Number.isInteger(n) || n <= 0 || n > MAX_HISTORIAL) {
      throw badRequest(`El límite debe ser un entero entre 1 y ${MAX_HISTORIAL}.`, 'INVALID_FILTER');
    }
  }
  return repo.listTurnosCerrados(n).map((turno) => toTurnoDTO(turno));
}

module.exports = {
  obtenerTurnoActual,
  abrirTurno,
  registrarMovimiento,
  cerrarTurno,
  listarHistorial,
};
