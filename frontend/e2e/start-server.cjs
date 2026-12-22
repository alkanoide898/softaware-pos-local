/**
 * Servidor aislado para las pruebas E2E de Playwright.
 *
 * Se ejecuta con el backend real y el frontend compilado (frontend/dist), usando
 * una base SQLite y una carpeta de respaldos temporales que se limpian en cada
 * ejecución. Así las pruebas nunca tocan backend/data ni backend/backups.
 */
const fs = require('node:fs');
const path = require('node:path');

const port = Number(process.env.E2E_PORT) || 3101;
const baseURL = process.env.E2E_BASE_URL || `http://127.0.0.1:${port}`;
const tmpDir = path.join(__dirname, '.tmp');

fs.rmSync(tmpDir, { recursive: true, force: true });
fs.mkdirSync(tmpDir, { recursive: true });

// Estas variables deben definirse antes de cargar el backend (config/env.js).
process.env.NODE_ENV = 'test';
process.env.PORT = String(port);
process.env.JWT_SECRET = 'e2e-playwright-secret-solo-para-pruebas-1234567890abcdef';
process.env.JWT_EXPIRES_IN = '2h';
process.env.DB_PATH = path.join(tmpDir, 'e2e.db');
process.env.BACKUPS_DIR = path.join(tmpDir, 'backups');
process.env.FRONTEND_DIST = path.resolve(__dirname, '..', 'dist');
process.env.CORS_ORIGIN = baseURL;
process.env.ALLOW_LAN_ORIGINS = 'false';

require(path.resolve(__dirname, '..', '..', 'backend', 'src', 'server.js'));
