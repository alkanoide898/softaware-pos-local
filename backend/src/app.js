const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { CORS_ORIGINS, ALLOW_LAN_ORIGINS, FRONTEND_DIST } = require('./config/env');
const { db } = require('./config/database');
const AppError = require('./shared/utils/AppError');
const { notFoundHandler, globalErrorHandler } = require('./shared/middlewares/errorHandler');
const { authRoutes } = require('./modules/auth');
const { catalogoRoutes } = require('./modules/catalogo');
const { pedidosRoutes } = require('./modules/pedidos');
const { reportesRoutes } = require('./modules/reportes');
const { backupsRoutes } = require('./modules/backups');
const { insumosRoutes } = require('./modules/insumos');
const { cajaRoutes } = require('./modules/caja');

const app = express();

// 1. Cabeceras HTTP de seguridad.
// El POS corre en HTTP dentro de la red local: se desactiva `upgrade-insecure-requests`,
// que rompería la carga de la interfaz desde tablets (http://192.168.x.x).
app.set('trust proxy', false);
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: { 'upgrade-insecure-requests': null },
    },
    strictTransportSecurity: false,
  })
);

// 2. CORS restringido: orígenes de .env, el propio servidor (misma origen) y,
// opcionalmente, dispositivos de la red local privada (tablet de cocina, etc.).
const PRIVATE_LAN_HOST_RE =
  /^(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/;

function isOriginAllowed(origin, req) {
  if (CORS_ORIGINS.includes(origin)) return true;
  let parsed;
  try {
    parsed = new URL(origin);
  } catch (_e) {
    return false;
  }
  // Misma origen (la interfaz servida por este mismo backend)
  if (req.headers.host && parsed.host === req.headers.host) return true;
  return ALLOW_LAN_ORIGINS && PRIVATE_LAN_HOST_RE.test(parsed.hostname);
}

app.use(
  cors((req, callback) => {
    const origin = req.headers.origin;
    const base = {
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: true,
    };
    // Permitir peticiones sin cabecera Origin (healthchecks, herramientas locales)
    if (!origin || isOriginAllowed(origin, req)) {
      return callback(null, { ...base, origin: true });
    }
    return callback(
      new AppError(`Origen (${origin}) no autorizado por política CORS.`, 403, 'CORS_FORBIDDEN')
    );
  })
);

// 3. Parseo seguro de JSON con límite de tamaño para proteger memoria
app.use(express.json({ limit: '100kb' }));

// 4. Endpoint de estado de salud del sistema local
app.get('/api/health', (_req, res) => {
  const journalMode = db.pragma('journal_mode', { simple: true });
  const foreignKeys = db.pragma('foreign_keys', { simple: true });

  res.status(200).json({
    ok: true,
    status: 'operativo',
    database: {
      connected: Boolean(db.open),
      journalMode,
      foreignKeys: foreignKeys === 1,
    },
    timestamp: new Date().toISOString(),
  });
});

// 5. Rutas modulares por dominio de negocio
app.use('/api/auth', authRoutes);
app.use('/api/catalogo', catalogoRoutes);
app.use('/api/pedidos', pedidosRoutes);
// Próximas etapas:
app.use('/api/reportes', reportesRoutes);
app.use('/api/backups', backupsRoutes);
app.use('/api/insumos', insumosRoutes);
app.use('/api/caja', cajaRoutes);

// 6. Interfaz web compilada (frontend/dist): permite operar todo desde un único puerto.
// Cualquier ruta que no sea /api devuelve index.html (React Router).
if (fs.existsSync(path.join(FRONTEND_DIST, 'index.html'))) {
  app.use(express.static(FRONTEND_DIST, { index: false, maxAge: '1h' }));
  app.get(/^\/(?!api(\/|$)).*/, (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
  });
}

// 7. Manejo de rutas no encontradas y errores globales
app.use(notFoundHandler);
app.use(globalErrorHandler);

module.exports = app;
