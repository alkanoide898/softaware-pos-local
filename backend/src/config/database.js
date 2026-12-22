const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { DB_PATH } = require('./env');

// Asegurar que la carpeta contenedora de la base de datos exista
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(DB_PATH);

// Pragmas críticos de estabilidad, concurrencia y consistencia referencial
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');
db.pragma('synchronous = NORMAL');

/**
 * Inicializa las tablas e índices del sistema de forma idempotente dentro de una transacción.
 */
function initDatabase() {
  const createSchema = db.transaction(() => {
    // 1. Usuarios y roles internos
    db.exec(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        username TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        rol TEXT NOT NULL CHECK (rol IN ('admin', 'cajero', 'cocina')),
        activo INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
        token_version INTEGER NOT NULL DEFAULT 0,
        creado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );
    `);

    // Migración segura: versión de sesión para revocar JWT (logout, cambio/reseteo de contraseña, estado)
    const columnasUsuarios = db.prepare('PRAGMA table_info(usuarios)').all().map((c) => c.name);
    if (!columnasUsuarios.includes('token_version')) {
      db.exec('ALTER TABLE usuarios ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0');
    }

    // 2. Categorías del menú
    db.exec(`
      CREATE TABLE IF NOT EXISTS categorias (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL UNIQUE,
        orden INTEGER NOT NULL DEFAULT 0,
        activa INTEGER NOT NULL DEFAULT 1 CHECK (activa IN (0, 1))
      );
    `);

    // 3. Productos del catálogo (precios en CLP entero sin decimales)
    db.exec(`
      CREATE TABLE IF NOT EXISTS productos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        categoria_id INTEGER NOT NULL,
        nombre TEXT NOT NULL,
        descripcion TEXT NOT NULL DEFAULT '',
        precio INTEGER NOT NULL CHECK (precio >= 0),
        disponible INTEGER NOT NULL DEFAULT 1 CHECK (disponible IN (0, 1)),
        FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON DELETE RESTRICT ON UPDATE CASCADE
      );
    `);

    // 4. Cabecera de Pedidos
    db.exec(`
      CREATE TABLE IF NOT EXISTS pedidos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        numero_orden INTEGER NOT NULL,
        cliente_nombre TEXT NOT NULL,
        cliente_telefono TEXT NOT NULL DEFAULT '',
        tipo_entrega TEXT NOT NULL DEFAULT 'retiro' CHECK (tipo_entrega IN ('local', 'retiro', 'delivery')),
        direccion_entrega TEXT NOT NULL DEFAULT '',
        costo_envio INTEGER NOT NULL DEFAULT 0 CHECK (costo_envio >= 0),
        total INTEGER NOT NULL CHECK (total >= 0),
        metodo_pago TEXT NOT NULL CHECK (metodo_pago IN ('efectivo', 'debito', 'credito', 'transferencia')),
        pagado INTEGER NOT NULL DEFAULT 0 CHECK (pagado IN (0, 1)),
        estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'en_preparacion', 'listo', 'entregado', 'cancelado')),
        notas TEXT NOT NULL DEFAULT '',
        creado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );
    `);

    // 5. Detalle de Pedidos (guarda precio_unitario histórico al momento de la venta)
    db.exec(`
      CREATE TABLE IF NOT EXISTS detalle_pedidos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pedido_id INTEGER NOT NULL,
        producto_id INTEGER NOT NULL,
        cantidad INTEGER NOT NULL CHECK (cantidad > 0),
        precio_unitario INTEGER NOT NULL CHECK (precio_unitario >= 0),
        subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
        FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE RESTRICT ON UPDATE CASCADE
      );
    `);

    // 6. Extras con costo adicional
    db.exec(`
      CREATE TABLE IF NOT EXISTS extras (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL UNIQUE,
        precio INTEGER NOT NULL CHECK (precio >= 0),
        disponible INTEGER NOT NULL DEFAULT 1 CHECK (disponible IN (0, 1))
      );
    `);

    // 7. Qué extras aplican a cada producto
    db.exec(`
      CREATE TABLE IF NOT EXISTS producto_extras (
        producto_id INTEGER NOT NULL,
        extra_id INTEGER NOT NULL,
        PRIMARY KEY (producto_id, extra_id),
        FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY (extra_id) REFERENCES extras(id) ON DELETE CASCADE ON UPDATE CASCADE
      );
    `);

    // 8. Extras elegidos por línea de pedido (precio y nombre histórico)
    db.exec(`
      CREATE TABLE IF NOT EXISTS detalle_pedido_extras (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        detalle_pedido_id INTEGER NOT NULL,
        extra_id INTEGER NOT NULL,
        nombre_extra TEXT NOT NULL,
        precio_unitario INTEGER NOT NULL CHECK (precio_unitario >= 0),
        FOREIGN KEY (detalle_pedido_id) REFERENCES detalle_pedidos(id) ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY (extra_id) REFERENCES extras(id) ON DELETE RESTRICT ON UPDATE CASCADE
      );
    `);

    // 9. Insumos (stock de ingredientes)
    db.exec(`
      CREATE TABLE IF NOT EXISTS insumos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL UNIQUE,
        unidad TEXT NOT NULL CHECK (unidad IN ('kg', 'g', 'L', 'ml', 'unid')),
        stock_actual REAL NOT NULL DEFAULT 0 CHECK (stock_actual >= 0),
        stock_minimo REAL NOT NULL DEFAULT 0 CHECK (stock_minimo >= 0),
        activo INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
        actualizado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );
    `);

    // 10. Historial de movimientos de insumos (entrada, salida, ajuste)
    db.exec(`
      CREATE TABLE IF NOT EXISTS movimientos_insumo (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        insumo_id INTEGER NOT NULL,
        tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'salida', 'ajuste')),
        cantidad REAL NOT NULL,
        motivo TEXT NOT NULL DEFAULT '',
        usuario_id INTEGER NOT NULL,
        creado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (insumo_id) REFERENCES insumos(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT ON UPDATE CASCADE
      );
    `);

    // Migración segura: columnas de pago en efectivo (monto recibido y vuelto) en pedidos existentes
    const columnasPedidos = db.prepare('PRAGMA table_info(pedidos)').all().map((c) => c.name);
    if (!columnasPedidos.includes('monto_pagado')) {
      db.exec('ALTER TABLE pedidos ADD COLUMN monto_pagado INTEGER');
    }
    if (!columnasPedidos.includes('vuelto')) {
      db.exec('ALTER TABLE pedidos ADD COLUMN vuelto INTEGER');
    }

    // Turnos de caja (montos en CLP enteros)
    db.exec(`
      CREATE TABLE IF NOT EXISTS turnos_caja (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_apertura_id INTEGER NOT NULL,
        usuario_cierre_id INTEGER,
        monto_inicial INTEGER NOT NULL CHECK (monto_inicial >= 0),
        total_ventas_efectivo INTEGER NOT NULL DEFAULT 0,
        total_ingresos INTEGER NOT NULL DEFAULT 0,
        total_egresos INTEGER NOT NULL DEFAULT 0,
        efectivo_esperado INTEGER NOT NULL DEFAULT 0,
        efectivo_contado INTEGER CHECK (efectivo_contado IS NULL OR efectivo_contado >= 0),
        diferencia INTEGER,
        estado TEXT NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta', 'cerrada')),
        observaciones TEXT NOT NULL DEFAULT '',
        abierto_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        cerrado_en TEXT,
        pedido_corte_id INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (usuario_apertura_id) REFERENCES usuarios(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        FOREIGN KEY (usuario_cierre_id) REFERENCES usuarios(id) ON DELETE RESTRICT ON UPDATE CASCADE
      );
    `);

    // Migración segura: corte de pedidos al abrir el turno. Evita que pedidos creados
    // antes de abrir (o de un turno anterior en el mismo segundo) se cuenten en el turno actual.
    const columnasTurnos = db.prepare('PRAGMA table_info(turnos_caja)').all().map((c) => c.name);
    if (!columnasTurnos.includes('pedido_corte_id')) {
      db.exec('ALTER TABLE turnos_caja ADD COLUMN pedido_corte_id INTEGER NOT NULL DEFAULT 0');
    }

    db.exec(`
      CREATE TABLE IF NOT EXISTS movimientos_caja (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        turno_id INTEGER NOT NULL,
        usuario_id INTEGER NOT NULL,
        tipo TEXT NOT NULL CHECK (tipo IN ('ingreso', 'egreso')),
        monto INTEGER NOT NULL CHECK (monto > 0),
        motivo TEXT NOT NULL DEFAULT '',
        creado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (turno_id) REFERENCES turnos_caja(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT ON UPDATE CASCADE
      );
    `);

    // Índices para consultas frecuentes en hora punta y reportes
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_turnos_caja_estado ON turnos_caja(estado);
      -- Garantiza a nivel de BD que solo exista un turno abierto a la vez
      CREATE UNIQUE INDEX IF NOT EXISTS idx_turnos_caja_unico_abierto ON turnos_caja(estado) WHERE estado = 'abierta';
      CREATE INDEX IF NOT EXISTS idx_movimientos_caja_turno ON movimientos_caja(turno_id);
      CREATE INDEX IF NOT EXISTS idx_productos_categoria ON productos(categoria_id);
      CREATE INDEX IF NOT EXISTS idx_productos_disponible ON productos(disponible);
      CREATE INDEX IF NOT EXISTS idx_pedidos_estado ON pedidos(estado);
      CREATE INDEX IF NOT EXISTS idx_pedidos_creado_en ON pedidos(creado_en);
      CREATE INDEX IF NOT EXISTS idx_detalle_pedidos_pedido ON detalle_pedidos(pedido_id);
      -- El número de orden es correlativo por día: nunca puede repetirse dentro del mismo día
      CREATE UNIQUE INDEX IF NOT EXISTS idx_pedidos_dia_numero ON pedidos(date(creado_en), numero_orden);
      CREATE INDEX IF NOT EXISTS idx_producto_extras_extra ON producto_extras(extra_id);
      CREATE INDEX IF NOT EXISTS idx_detalle_pedido_extras_detalle ON detalle_pedido_extras(detalle_pedido_id);
      CREATE INDEX IF NOT EXISTS idx_detalle_pedido_extras_extra ON detalle_pedido_extras(extra_id);
      CREATE INDEX IF NOT EXISTS idx_movimientos_insumo_insumo ON movimientos_insumo(insumo_id);
      CREATE INDEX IF NOT EXISTS idx_movimientos_insumo_creado_en ON movimientos_insumo(creado_en);
    `);
  });

  createSchema();
}

function closeDatabase() {
  if (db && db.open) {
    db.close();
  }
}

// Los repositorios preparan sus sentencias SQL al ser cargados, por lo que las tablas
// deben existir en cuanto se abre la conexión (incluso en una base de datos recién creada).
// La creación es idempotente (CREATE TABLE IF NOT EXISTS).
initDatabase();

module.exports = {
  db,
  initDatabase,
  closeDatabase,
};
