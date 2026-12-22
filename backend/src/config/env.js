const path = require('path');
const dotenv = require('dotenv');

// Cargar siempre el archivo .env desde la raíz de /backend
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const BACKEND_ROOT = path.resolve(__dirname, '../..');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.trim().length < 16) {
  console.error(
    '[FATAL] JWT_SECRET no está definido o es demasiado corto (mínimo 16 caracteres). Verifica backend/.env'
  );
  process.exit(1);
}

const rawOrigins = process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173';
const CORS_ORIGINS = rawOrigins
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

module.exports = {
  PORT: Number(process.env.PORT) || 3001,
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '12h',
  CORS_ORIGINS,
  DB_PATH: path.resolve(BACKEND_ROOT, process.env.DB_PATH || './data/sushi_pos.db'),
  BACKUPS_DIR: path.resolve(BACKEND_ROOT, process.env.BACKUPS_DIR || './backups'),
  // Interfaz compilada (npm run build en /frontend) servida por este mismo backend
  FRONTEND_DIST: path.resolve(BACKEND_ROOT, process.env.FRONTEND_DIST || '../frontend/dist'),
  // Acepta peticiones desde dispositivos de la red local privada (tablet de cocina, etc.)
  ALLOW_LAN_ORIGINS: String(process.env.ALLOW_LAN_ORIGINS || 'true').toLowerCase() !== 'false',
};
