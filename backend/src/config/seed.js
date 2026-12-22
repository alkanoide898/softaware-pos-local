const bcrypt = require('bcrypt');
const { db, initDatabase, closeDatabase } = require('./database');

const SALT_ROUNDS = 10;

async function seedDatabase() {
  initDatabase();

  // Pre-calcular hashes con bcrypt fuera de la transacción síncrona de SQLite
  const adminHash = await bcrypt.hash('admin123', SALT_ROUNDS);
  const cajeroHash = await bcrypt.hash('cajero123', SALT_ROUNDS);
  const cocinaHash = await bcrypt.hash('cocina123', SALT_ROUNDS);

  const runSeedTx = db.transaction(() => {
    const findUserStmt = db.prepare('SELECT id FROM usuarios WHERE username = ?');
    const insertUserStmt = db.prepare(`
      INSERT INTO usuarios (nombre, username, password_hash, rol, activo)
      VALUES (?, ?, ?, ?, 1)
    `);

    // 1. Usuario Admin por defecto (+ cuentas opcionales de prueba para Cajero y Cocina)
    const initialUsers = [
      { nombre: 'Administrador General', username: 'admin', hash: adminHash, rol: 'admin' },
      { nombre: 'Caja Principal', username: 'cajero', hash: cajeroHash, rol: 'cajero' },
      { nombre: 'Equipo Cocina', username: 'cocina', hash: cocinaHash, rol: 'cocina' },
    ];

    let usersInserted = 0;
    for (const u of initialUsers) {
      if (!findUserStmt.get(u.username)) {
        insertUserStmt.run(u.nombre, u.username, u.hash, u.rol);
        usersInserted++;
      }
    }

    // 2. Categorías y productos de ejemplo (solo si el catálogo está vacío)
    const categoryCount = db.prepare('SELECT COUNT(*) AS total FROM categorias').get().total;
    let categoriesInserted = 0;
    let productsInserted = 0;

    if (categoryCount === 0) {
      const insertCategoryStmt = db.prepare(`
        INSERT INTO categorias (nombre, orden, activa)
        VALUES (?, ?, 1)
      `);
      const insertProductStmt = db.prepare(`
        INSERT INTO productos (categoria_id, nombre, descripcion, precio, disponible)
        VALUES (?, ?, ?, ?, 1)
      `);

      // Categoría 1: Rolls Especiales
      const catEspeciales = insertCategoryStmt.run('Rolls Especiales', 1);
      const catEspecialesId = catEspeciales.lastInsertRowid;
      categoriesInserted++;

      const productosEspeciales = [
        {
          nombre: 'Acevichado Roll (10 cortes)',
          descripcion: 'Relleno de camarón furai y palta, cubierto en atún/salmón con salsa acevichada de la casa.',
          precio: 6990,
        },
        {
          nombre: 'Sake Avocado Roll (10 cortes)',
          descripcion: 'Relleno de queso crema y cebollín, envuelto en salmón fresco y palta.',
          precio: 6490,
        },
        {
          nombre: 'Tori Furai Tempura (10 cortes)',
          descripcion: 'Roll frito en panko relleno de pollo teriyaki, queso crema y palta.',
          precio: 5990,
        },
      ];

      for (const p of productosEspeciales) {
        insertProductStmt.run(catEspecialesId, p.nombre, p.descripcion, p.precio);
        productsInserted++;
      }

      // Categoría 2: Handrolls & Calientes
      const catCalientes = insertCategoryStmt.run('Handrolls & Calientes', 2);
      const catCalientesId = catCalientes.lastInsertRowid;
      categoriesInserted++;

      const productosCalientes = [
        {
          nombre: 'Handroll Camarón Queso Palta',
          descripcion: 'Cono apanado en panko crujiente relleno de camarón, queso crema, arroz y cebollín.',
          precio: 4290,
        },
        {
          nombre: 'Handroll Pollo Teriyaki',
          descripcion: 'Cono apanado en panko relleno de pollo teriyaki, queso crema y cebollín.',
          precio: 3990,
        },
        {
          nombre: 'Gyozas de Cerdo (5 unidades)',
          descripcion: 'Empanaditas japonesas selladas a la plancha con salsa ponzu.',
          precio: 4490,
        },
      ];

      for (const p of productosCalientes) {
        insertProductStmt.run(catCalientesId, p.nombre, p.descripcion, p.precio);
        productsInserted++;
      }
    }

    return { usersInserted, categoriesInserted, productsInserted };
  });

  const stats = runSeedTx();
  return stats;
}

// Si se ejecuta directamente con `npm run seed`
if (require.main === module) {
  seedDatabase()
    .then((stats) => {
      const journalMode = db.pragma('journal_mode', { simple: true });
      const foreignKeys = db.pragma('foreign_keys', { simple: true });
      console.log('==============================================');
      console.log('[SEED] Base de datos SQLite lista');
      console.log(`  Modo Journal : ${journalMode} (esperado: wal)`);
      console.log(`  Foreign Keys : ${foreignKeys === 1 ? 'ON' : 'OFF'}`);
      console.log(`  Usuarios nuevos   : ${stats.usersInserted}`);
      console.log(`  Categorías nuevas : ${stats.categoriesInserted}`);
      console.log(`  Productos nuevos  : ${stats.productsInserted}`);
      console.log('==============================================');
      closeDatabase();
    })
    .catch((err) => {
      console.error('[SEED ERROR] Falló la carga inicial:', err);
      closeDatabase();
      process.exit(1);
    });
}

module.exports = { seedDatabase };
