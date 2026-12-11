const pool = require("../config/db.js");

// Permite desplegar código nuevo antes de correr una migración opcional:
// si la columna todavía no existe, la funcionalidad queda desactivada en vez
// de romper la consulta entera.
const cache = new Map();

async function hasColumn(table, column) {
  const key = `${table}.${column}`;
  if (cache.has(key)) return cache.get(key);
  const [rows] = await pool.query(
    `SELECT 1 FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
    [table, column],
  );
  const exists = rows.length > 0;
  // Sólo se cachea el "sí": tras correr la migración se detecta sin reiniciar
  if (exists) cache.set(key, true);
  return exists;
}

async function hasTable(table) {
  const key = `table:${table}`;
  if (cache.has(key)) return true;
  const [rows] = await pool.query(
    "SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? LIMIT 1",
    [table],
  );
  if (rows.length) cache.set(key, true);
  return rows.length > 0;
}

module.exports = { hasColumn, hasTable };
