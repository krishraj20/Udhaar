const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const dbPath = path.isAbsolute(process.env.DB_PATH || '')
  ? process.env.DB_PATH
  : path.resolve(__dirname, process.env.DB_PATH || './data/vendorloan.db');
const dbDir = path.dirname(dbPath);

// Ensure the data directory exists
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

let db = null;

/**
 * Initialise sql.js and load/create the database file.
 * Returns the db instance (also exported as module.exports.db after init).
 */
async function initDB() {
  const SQL = await initSqlJs();

  // Load existing database file or create a new one
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
    console.log(`  Loaded existing database from ${dbPath}`);
  } else {
    db = new SQL.Database();
    console.log(`  Created new database at ${dbPath}`);
  }

  db.run('PRAGMA journal_mode = WAL');
  db.run('PRAGMA foreign_keys = ON');

  migrate();
  save(); // persist after migrations

  return db;
}

/**
 * Run all pending SQL migrations from the migrations/ folder.
 */
function migrate() {
  const migrationsDir = path.join(__dirname, 'migrations');

  db.run(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT UNIQUE NOT NULL,
      applied_at TEXT DEFAULT (datetime('now'))
    )
  `);

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  let applied = 0;
  for (const file of files) {
    const rows = db.exec(
      `SELECT 1 FROM _migrations WHERE filename = '${file.replace(/'/g, "''")}'`
    );
    if (rows.length === 0) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      db.exec(sql);
      db.run(`INSERT INTO _migrations (filename) VALUES ('${file.replace(/'/g, "''")}')`);
      console.log(`  ✔ Applied migration: ${file}`);
      applied++;
    }
  }

  if (applied === 0) {
    console.log('  All migrations up to date.');
  }
}

/**
 * Persist the in-memory database to disk.
 * Call after any write operation (or periodically).
 */
function save() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  }
}

/**
 * Get the db instance (after initDB has resolved).
 */
function getDB() {
  if (!db) throw new Error('Database not initialised — call initDB() first');
  return db;
}

/**
 * Execute a query and return a single row as an object.
 */
function queryOne(sql, params = []) {
  if (!db) throw new Error('Database not initialised — call initDB() first');
  const stmt = db.prepare(sql);
  stmt.bind(params);
  let row = null;
  if (stmt.step()) {
    row = stmt.getAsObject();
  }
  stmt.free();
  return row;
}

/**
 * Execute a query and return all matching rows as an array of objects.
 */
function queryAll(sql, params = []) {
  if (!db) throw new Error('Database not initialised — call initDB() first');
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

/**
 * Execute an INSERT / UPDATE / DELETE statement, persist to disk, and return rowid/changes.
 */
function run(sql, params = []) {
  if (!db) throw new Error('Database not initialised — call initDB() first');
  const stmt = db.prepare(sql);
  stmt.run(params);
  stmt.free();

  const [res] = db.exec('SELECT last_insert_rowid() AS id, changes() AS changes');
  const lastInsertRowid = res ? res.values[0][0] : null;
  const changes = res ? res.values[0][1] : 0;

  save();
  return { lastInsertRowid, changes };
}

module.exports = { initDB, getDB, save, queryOne, queryAll, run };
