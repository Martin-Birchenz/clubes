const mysql = require("mysql2/promise");
require("dotenv").config();

function buildSslConfig() {
  if (process.env.DB_SSL !== "true") return undefined;
  // Con el certificado CA de Aiven (DB_SSL_CA, contenido PEM) se verifica el
  // servidor. Sin él se mantiene el comportamiento anterior (cifrado sin
  // verificación) para no cortar el servicio: configurá DB_SSL_CA en producción.
  if (process.env.DB_SSL_CA) {
    return {
      ca: process.env.DB_SSL_CA.replace(/\\n/g, "\n"),
      rejectUnauthorized: true,
    };
  }
  return { rejectUnauthorized: false };
}

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
  // Las columnas DATE viajan como "YYYY-MM-DD": convertirlas a Date en UTC
  // hacía que en Argentina se mostrara el día anterior.
  dateStrings: ["DATE"],
  // TIMESTAMP se guardan en UTC (Aiven): se leen como UTC.
  timezone: "Z",
  ssl: buildSslConfig(),
});

module.exports = pool;
