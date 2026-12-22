const fs = require('fs');
const path = require('path');
const { BACKUPS_DIR } = require('../../config/env');
const { db } = require('../../config/database');
const AppError = require('../../shared/utils/AppError');

const BACKUP_EXT = '.db';
const BACKUP_NAME_RE = /^[A-Za-z0-9._-]+\.db$/;

// Respaldos automáticos: se identifican por el prefijo "auto-" y se rotan solos.
// Los respaldos manuales ("backup-") nunca se eliminan automáticamente.
const AUTO_PREFIX = 'auto';
const AUTO_RETENTION = 14;
const AUTO_MIN_INTERVAL_MS = 20 * 60 * 60 * 1000; // al menos ~1 por día
const AUTO_CHECK_EVERY_MS = 60 * 60 * 1000; // revisar cada hora

function asegurarDirectorio() {
  if (!fs.existsSync(BACKUPS_DIR)) {
    fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  }
}

function nombreTimestamp(date = new Date()) {
  return date.toISOString().replace(/[:.]/g, '-');
}

function metadatos(nombre, stat) {
  return {
    nombre,
    tamano: stat.size,
    creado_en: stat.mtime.toISOString(),
    automatico: nombre.startsWith(`${AUTO_PREFIX}-`),
  };
}

/**
 * Crea un respaldo consistente de la base SQLite usando la API de backup en línea
 * de better-sqlite3 (incluye los cambios que aún están en el WAL).
 */
async function crearBackup(prefijo = 'backup') {
  asegurarDirectorio();

  const base = `${prefijo}-${nombreTimestamp()}`;
  let nombre = `${base}${BACKUP_EXT}`;
  let destino = path.join(BACKUPS_DIR, nombre);
  let sufijo = 1;
  while (fs.existsSync(destino)) {
    nombre = `${base}-${sufijo}${BACKUP_EXT}`;
    destino = path.join(BACKUPS_DIR, nombre);
    sufijo += 1;
  }

  try {
    await db.backup(destino);
    const stat = fs.statSync(destino);
    if (stat.size === 0) {
      throw new AppError('El archivo de respaldo se generó vacío.', 500, 'BACKUP_EMPTY');
    }
    return metadatos(nombre, stat);
  } catch (err) {
    if (fs.existsSync(destino)) {
      try {
        fs.unlinkSync(destino);
      } catch (_e) {
        // Limpieza best-effort del archivo parcial
      }
    }
    throw err;
  }
}

function listarBackups() {
  asegurarDirectorio();
  const archivos = fs
    .readdirSync(BACKUPS_DIR)
    .filter((nombre) => BACKUP_NAME_RE.test(nombre))
    .map((nombre) => metadatos(nombre, fs.statSync(path.join(BACKUPS_DIR, nombre))))
    .sort((a, b) => b.creado_en.localeCompare(a.creado_en) || b.nombre.localeCompare(a.nombre));
  return archivos;
}

/** Elimina los respaldos automáticos más antiguos, conservando los últimos `AUTO_RETENTION`. */
function rotarBackupsAutomaticos() {
  const automaticos = listarBackups().filter((b) => b.automatico);
  const sobrantes = automaticos.slice(AUTO_RETENTION);
  for (const b of sobrantes) {
    try {
      fs.unlinkSync(path.join(BACKUPS_DIR, b.nombre));
    } catch (_e) {
      // Si no se puede borrar ahora, se reintenta en la próxima rotación
    }
  }
  return sobrantes.length;
}

/** Crea un respaldo automático solo si el último tiene más de ~1 día. */
async function backupAutomaticoSiCorresponde() {
  const ultimo = listarBackups().find((b) => b.automatico);
  if (ultimo && Date.now() - new Date(ultimo.creado_en).getTime() < AUTO_MIN_INTERVAL_MS) {
    return null;
  }
  const creado = await crearBackup(AUTO_PREFIX);
  rotarBackupsAutomaticos();
  return creado;
}

let timerAutomatico = null;

/** Programa respaldos automáticos (al iniciar y luego revisando cada hora). */
function iniciarBackupsAutomaticos({ log = console.log } = {}) {
  if (timerAutomatico) return;
  const ejecutar = async () => {
    try {
      const creado = await backupAutomaticoSiCorresponde();
      if (creado) log(`[BACKUP] Respaldo automático creado: ${creado.nombre}`);
    } catch (err) {
      console.error('[BACKUP] No se pudo crear el respaldo automático:', err.message);
    }
  };
  ejecutar();
  timerAutomatico = setInterval(ejecutar, AUTO_CHECK_EVERY_MS);
  timerAutomatico.unref();
}

function detenerBackupsAutomaticos() {
  if (timerAutomatico) {
    clearInterval(timerAutomatico);
    timerAutomatico = null;
  }
}

/** Devuelve la ruta absoluta segura de un respaldo existente (sin permitir path traversal). */
function resolverBackup(nombre) {
  if (typeof nombre !== 'string' || !BACKUP_NAME_RE.test(nombre) || path.basename(nombre) !== nombre) {
    throw new AppError('El nombre del respaldo no es válido.', 400, 'INVALID_BACKUP_NAME');
  }
  const ruta = path.resolve(BACKUPS_DIR, nombre);
  const raiz = path.resolve(BACKUPS_DIR) + path.sep;
  if (!ruta.startsWith(raiz) || !fs.existsSync(ruta)) {
    throw new AppError('El respaldo indicado no existe.', 404, 'BACKUP_NOT_FOUND');
  }
  return { ruta, nombre, metadatos: metadatos(nombre, fs.statSync(ruta)) };
}

module.exports = {
  crearBackup,
  listarBackups,
  resolverBackup,
  rotarBackupsAutomaticos,
  backupAutomaticoSiCorresponde,
  iniciarBackupsAutomaticos,
  detenerBackupsAutomaticos,
  BACKUPS_DIR,
};
