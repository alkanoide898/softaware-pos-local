import { formatCLP } from '../../shared/utils/formatters';

const pad = (n) => String(n).padStart(2, '0');

/** Etiqueta "20:00" para una hora 0-23. */
export const etiquetaHora = (h) => `${pad(h)}:00`;

/** Hora con más ventas (solo horas con pedidos), o null si no hubo ventas. */
export function horaPunta(porHora = []) {
  let mejor = null;
  for (const h of porHora) {
    if (h.pedidos > 0 && (mejor === null || h.total > mejor.total)) mejor = h;
  }
  return mejor;
}

function porcentaje(parte, total) {
  if (!total) return '0%';
  const p = (parte / total) * 100;
  if (p > 0 && p < 1) return '<1%';
  return `${Math.round(p)}%`;
}

/**
 * Frases en lenguaje humano a partir del dashboard. Se omiten las que no tienen datos.
 * Máximo 3 para que sea de lectura rápida.
 */
export function generarResumenHumano(d) {
  if (!d) return [];
  const frases = [];

  const punta = horaPunta(d.por_hora);
  if (punta) {
    frases.push(
      `Tu mejor hora fue entre ${etiquetaHora(punta.hora)} y ${etiquetaHora((punta.hora + 1) % 24)} (${formatCLP(punta.total)}).`
    );
  }

  if (d.total_extras > 0 && d.total_vendido > 0) {
    frases.push(
      `Los extras aportaron ${formatCLP(d.total_extras)} (${porcentaje(d.total_extras, d.total_vendido)} de las ventas).`
    );
  }

  if (d.pedidos_cancelados > 0) {
    const n = d.pedidos_cancelados;
    frases.push(
      `Tuviste ${n} ${n === 1 ? 'pedido cancelado' : 'pedidos cancelados'} por ${formatCLP(d.monto_cancelado)}.`
    );
  }

  if (frases.length === 0 && d.pedidos_validos === 0) {
    frases.push('Aún no hay ventas registradas en este periodo.');
  }
  return frases.slice(0, 3);
}
