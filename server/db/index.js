const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const SERVER_ROOT = path.resolve(__dirname, '..');
const configuredPath = process.env.DB_PATH || './db/hotel.db';
const DB_FILE = path.isAbsolute(configuredPath)
  ? configuredPath
  : path.resolve(SERVER_ROOT, configuredPath);

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });

const db = new Database(DB_FILE);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function runSqlFile(filePath) {
  const sql = fs.readFileSync(filePath, 'utf8');
  db.exec(sql);
}

function getColumnSet(tableName) {
  const rows = db.prepare(`PRAGMA table_info(${tableName})`).all();
  return new Set(rows.map((r) => r.name));
}

function ensureColumn(tableName, colName, colDefinition) {
  const cols = getColumnSet(tableName);
  if (cols.size > 0 && !cols.has(colName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${colName} ${colDefinition}`);
  }
}

function runMigrations() {
  // Safely upgrade an existing hotel.db without dropping existing records
  ensureColumn('rooms', 'view_type', "TEXT NOT NULL DEFAULT 'City'");
  ensureColumn('rooms', 'bed_type', "TEXT NOT NULL DEFAULT 'Queen'");
  ensureColumn('rooms', 'amenities', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn('rooms', 'description', "TEXT NOT NULL DEFAULT ''");

  ensureColumn('guests', 'id_type', "TEXT NOT NULL DEFAULT 'Passport'");
  ensureColumn('guests', 'is_vip', 'INTEGER NOT NULL DEFAULT 0');

  ensureColumn('bookings', 'guests_count', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn('bookings', 'extra_services', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn('bookings', 'extras_total', 'REAL NOT NULL DEFAULT 0');
  ensureColumn('bookings', 'discount_amount', 'REAL NOT NULL DEFAULT 0');
  ensureColumn('bookings', 'tax_rate', 'REAL NOT NULL DEFAULT 0');
  ensureColumn('bookings', 'tax_amount', 'REAL NOT NULL DEFAULT 0');
  ensureColumn('bookings', 'payment_method', "TEXT NOT NULL DEFAULT 'card'");
}

function initDatabase({ reset = false } = {}) {
  if (reset) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      DROP TABLE IF EXISTS booking_events;
      DROP TABLE IF EXISTS activity_logs;
      DROP TABLE IF EXISTS settings;
      DROP TABLE IF EXISTS appointments;
      DROP TABLE IF EXISTS bookings;
      DROP TABLE IF EXISTS guests;
      DROP TABLE IF EXISTS rooms;
      DROP TABLE IF EXISTS users;
      PRAGMA foreign_keys = ON;
    `);
  }

  runMigrations();
  runSqlFile(path.join(__dirname, 'schema.sql'));
  db.prepare('INSERT OR IGNORE INTO settings (id) VALUES (1)').run();

  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  let seeded = false;

  if (userCount === 0) {
    runSqlFile(path.join(__dirname, 'seed.sql'));
    seeded = true;
  }

  return { dbFile: DB_FILE, seeded };
}

module.exports = {
  db,
  DB_FILE,
  initDatabase,
};
