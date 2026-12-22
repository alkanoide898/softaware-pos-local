const AppError = require('../../shared/utils/AppError');
const { esFechaISOValida, hoyLocalISO, diasEnRango, pad } = require('../../shared/utils/fechas');
// Aislamiento entre m��dulos: reportes solo lee a travǸs de la interfaz pǧblica de `pedidos`
const { pedidosService } = require('../pedidos');
const repo = require('./reportesRepository');

const MAX_DIAS_RANGO = 366;
const MAX_LIMITE_TOP = 50;
const DEFAULT_LIMITE_TOP = 5;

function badRequest(message, code = 'INVALID_FILTER') {
  return new AppError(message, 400, code);
}

function parseFecha(value) {
  if (!esFechaISOValida(value)) {
    throw badRequest('La fecha debe ser una fecha real con formato AAAA-MM-DD (ej: 2026-12-19).', 'INVALID_DATE');
  }
  return value;
}

function fechaPorDefecto(value, label = 'fecha') {
  if (value === undefined || value === '') return hoyLocalISO();
  return parseFecha(value, label);
}

function parseLimite(value) {
  if (value === undefined || value === '') return DEFAULT_LIMITE_TOP;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > MAX_LIMITE_TOP) {
    throw badRequest(`El l��mite debe ser un entero entre 1 y ${MAX_LIMITE_TOP}.`, 'INVALID_FILTER');
  }
  return n;
}

/** Resumen de ventas de un d��a (por defecto hoy). Los pedidos cancelados nunca suman. */
function obtenerResumenVentas({ fecha } = {}) {
  const fechaValida = fechaPorDefecto(fecha);
  const resumen = pedidosService.obtenerResumenVentas(fechaValida);
  return { fecha: fechaValida, ...resumen };
}

/** Productos mǭs vendidos en un rango inclusivo de fechas. Excluye pedidos cancelados. */
function obtenerTopProductos({ desde, hasta, limite } = {}) {
  const fechaHasta = fechaPorDefecto(hasta, 'hasta');
  let fechaDesde;
  if (desde === undefined || desde === '') {
    const [y, m, d] = fechaHasta.split('-').map(Number);
    const inicio = new Date(Date.UTC(y, m - 1, d));
    inicio.setUTCDate(inicio.getUTCDate() - 6);
    fechaDesde = `${inicio.getUTCFullYear()}-${pad(inicio.getUTCMonth() + 1)}-${pad(inicio.getUTCDate())}`;
  } else {
    fechaDesde = parseFecha(desde, 'desde');
  }

  if (fechaDesde > fechaHasta) {
    throw badRequest('La fecha "desde" no puede ser posterior a la fecha "hasta".', 'INVALID_DATE_RANGE');
  }
  if (diasEnRango(fechaDesde, fechaHasta) > MAX_DIAS_RANGO) {
    throw badRequest(`El rango de fechas no puede superar los ${MAX_DIAS_RANGO} d��as.`, 'INVALID_DATE_RANGE');
  }

  const limiteValido = parseLimite(limite);
  const productos = pedidosService.obtenerTopProductos({
    desde: fechaDesde,
    hasta: fechaHasta,
    limite: limiteValido,
  });

  return { desde: fechaDesde, hasta: fechaHasta, limite: limiteValido, productos };
}

// ---------- Análisis por rango de fechas ----------

const DEFAULT_LIMITE_RANKING = 10;

function sumarDias(fechaISO, dias) {
  const [y, m, d] = fechaISO.split('-').map(Number);
  const fecha = new Date(Date.UTC(y, m - 1, d));
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return `${fecha.getUTCFullYear()}-${pad(fecha.getUTCMonth() + 1)}-${pad(fecha.getUTCDate())}`;
}

/**
 * Valida el rango `desde`/`hasta` (ambos por defecto hoy). Devuelve también los límites
 * [desdeTs, hastaExcl) listos para comparar contra `creado_en` y la cantidad de días.
 */
function resolverRango({ desde, hasta } = {}) {
  const fechaDesde = fechaPorDefecto(desde, 'desde');
  const fechaHasta = fechaPorDefecto(hasta, 'hasta');
  if (fechaDesde > fechaHasta) {
    throw badRequest('La fecha "desde" no puede ser posterior a la fecha "hasta".', 'INVALID_DATE_RANGE');
  }
  const dias = diasEnRango(fechaDesde, fechaHasta);
  if (dias > MAX_DIAS_RANGO) {
    throw badRequest(`El rango de fechas no puede superar los ${MAX_DIAS_RANGO} días.`, 'INVALID_DATE_RANGE');
  }
  return {
    desde: fechaDesde,
    hasta: fechaHasta,
    dias,
    desdeTs: `${fechaDesde} 00:00:00`,
    hastaExcl: `${sumarDias(fechaHasta, 1)} 00:00:00`,
  };
}

function parseLimiteRanking(value) {
  if (value === undefined || value === '') return DEFAULT_LIMITE_RANKING;
  return parseLimite(value);
}

function calcularTotalesPeriodo(desdeTs, hastaExcl) {
  const t = repo.getTotales(desdeTs, hastaExcl);
  return {
    total_vendido: t.total_vendido,
    pedidos_validos: t.pedidos_validos,
    pedidos_cancelados: t.pedidos_cancelados,
    monto_cancelado: t.monto_cancelado,
    ticket_promedio: t.pedidos_validos > 0 ? Math.round(t.total_vendido / t.pedidos_validos) : 0,
    total_extras: repo.getTotalExtras(desdeTs, hastaExcl),
  };
}

/** Resumen ejecutivo del periodo + comparativa contra el periodo previo de igual duración. */
function obtenerDashboard(query = {}) {
  const rango = resolverRango(query);
  const totales = calcularTotalesPeriodo(rango.desdeTs, rango.hastaExcl);

  const anteriorHasta = sumarDias(rango.desde, -1);
  const anteriorDesde = sumarDias(rango.desde, -rango.dias);
  const anterior = repo.getTotales(`${anteriorDesde} 00:00:00`, rango.desdeTs);
  const totalAnterior = anterior.total_vendido;
  const variacion =
    totalAnterior === 0
      ? null
      : Math.round(((totales.total_vendido - totalAnterior) / totalAnterior) * 1000) / 10;

  // 24 posiciones (0-23), incluidas las horas sin movimiento, para graficar directamente
  const porHora = Array.from({ length: 24 }, (_, hora) => ({ hora, pedidos: 0, total: 0 }));
  for (const fila of repo.getPorHora(rango.desdeTs, rango.hastaExcl)) {
    porHora[fila.hora] = { hora: fila.hora, pedidos: fila.pedidos, total: fila.total };
  }

  return {
    desde: rango.desde,
    hasta: rango.hasta,
    dias: rango.dias,
    ...totales,
    comparativa: {
      periodo_anterior: { desde: anteriorDesde, hasta: anteriorHasta },
      total_anterior: totalAnterior,
      variacion_porcentual: variacion,
    },
    por_metodo_pago: repo.getPorMetodoPago(rango.desdeTs, rango.hastaExcl),
    por_tipo_entrega: repo.getPorTipoEntrega(rango.desdeTs, rango.hastaExcl),
    por_hora: porHora,
  };
}

function obtenerProductosExtras(query = {}) {
  const rango = resolverRango(query);
  const limite = parseLimiteRanking(query.limite);
  return {
    desde: rango.desde,
    hasta: rango.hasta,
    limite,
    top_productos: repo.getTopProductos(rango.desdeTs, rango.hastaExcl, limite),
    por_categoria: repo.getPorCategoria(rango.desdeTs, rango.hastaExcl),
    top_extras: repo.getTopExtras(rango.desdeTs, rango.hastaExcl, limite),
  };
}

function obtenerOperacion(query = {}) {
  const rango = resolverRango(query);
  const limite = parseLimiteRanking(query.limite);

  const resumenCaja = repo.getResumenCaja(rango.desdeTs, rango.hastaExcl);
  const porTipo = new Map(
    repo.getMovimientosInsumoPorTipo(rango.desdeTs, rango.hastaExcl).map((f) => [f.tipo, f.movimientos])
  );

  return {
    desde: rango.desde,
    hasta: rango.hasta,
    caja: {
      ...resumenCaja,
      turnos: repo.listTurnosCerrados(rango.desdeTs, rango.hastaExcl),
    },
    movimientos_insumos: {
      resumen: ['entrada', 'salida', 'ajuste'].map((tipo) => ({ tipo, movimientos: porTipo.get(tipo) || 0 })),
      top_salidas: repo.getTopSalidasInsumos(rango.desdeTs, rango.hastaExcl, limite),
    },
  };
}

const CSV_COLUMNAS = ['id', 'fecha', 'hora', 'estado', 'tipo_entrega', 'metodo_pago', 'total', 'monto_pagado', 'vuelto'];

/** Valor de celda CSV: null -> vacío; se entrecomilla ante comas, comillas o saltos de línea. */
function celdaCsv(valor) {
  if (valor === null || valor === undefined) return '';
  const texto = String(valor);
  return /[",\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

/** Listado de pedidos del rango en CSV (con BOM UTF-8 para que Excel lo abra correctamente). */
function exportarCsv(query = {}) {
  const rango = resolverRango(query);
  const filas = repo.listPedidosParaCsv(rango.desdeTs, rango.hastaExcl);
  const lineas = [CSV_COLUMNAS.join(',')];
  for (const fila of filas) {
    lineas.push(CSV_COLUMNAS.map((col) => celdaCsv(fila[col])).join(','));
  }
  return { filename: 'reporte-ventas.csv', contenido: `\uFEFF${lineas.join('\r\n')}\r\n` };
}

module.exports = {
  obtenerDashboard,
  obtenerProductosExtras,
  obtenerOperacion,
  exportarCsv,
  obtenerResumenVentas,
  obtenerTopProductos,
  MAX_DIAS_RANGO,
  MAX_LIMITE_TOP,
};
