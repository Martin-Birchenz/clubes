require("dotenv").config();
const app = require("./src/app.js");
const pool = require("./src/config/db.js");

const PORT = process.env.PORT || 3000;

function assertConfig() {
  const missing = ["JWT_SECRET", "DB_HOST", "DB_USER", "DB_NAME"].filter(
    (k) => !process.env[k],
  );
  if (missing.length) {
    throw new Error(`Faltan variables de entorno: ${missing.join(", ")}`);
  }
  if (
    process.env.NODE_ENV === "production" &&
    process.env.JWT_SECRET.length < 32
  ) {
    throw new Error("JWT_SECRET debe tener al menos 32 caracteres en producción");
  }
}

async function startServer() {
  try {
    assertConfig();
    const conn = await pool.getConnection();
    console.log("✅ MySQL (Aiven) conectado correctamente");
    conn.release();

    app.listen(PORT, () => {
      console.log(
        `🚀 Core Deportivo API corriendo en http://localhost:${PORT}`,
      );
    });
  } catch (error) {
    console.error("❌ Error fatal al iniciar servidor:", error.message);
    process.exit(1);
  }
}

startServer();
