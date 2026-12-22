const app = require('./app');
const { PORT } = require('./config/env');
const { db, initDatabase, closeDatabase } = require('./config/database');
const { seedDatabase } = require('./config/seed');

let server;

async function bootstrap() {
  initDatabase();

  // Si la base de datos recién se crea y no tiene usuarios, ejecutar seed inicial automáticamente
  const userCount = db.prepare('SELECT COUNT(*) AS total FROM usuarios').get().total;
  if (userCount === 0) {
    console.log('[BOOT] Base de datos nueva detectada. Cargando datos iniciales (seed)...');
    await seedDatabase();
  }

  const journalMode = db.pragma('journal_mode', { simple: true });

  server = app.listen(PORT, '0.0.0.0', () => {
    console.log('=====================================================');
    console.log(`  Sushi POS Backend Local activo en puerto ${PORT}`);
    console.log(`  API Health : http://localhost:${PORT}/api/health`);
    console.log(`  SQLite Mode: ${String(journalMode).toUpperCase()}`);
    console.log('=====================================================');
  });
}

function gracefulShutdown(signal) {
  console.log(`\n[${signal}] Cerrando servidor y sincronizando SQLite WAL...`);
  if (server) {
    server.close(() => {
      closeDatabase();
      console.log('[OK] Servidor cerrado de forma segura.');
      process.exit(0);
    });
  } else {
    closeDatabase();
    process.exit(0);
  }
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[ALERTA] Promesa rechazada no capturada:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[CRÍTICO] Excepción no capturada:', err);
});

bootstrap().catch((err) => {
  console.error('[FATAL] No se pudo iniciar el servidor:', err);
  closeDatabase();
  process.exit(1);
});
