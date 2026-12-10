const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { errorHandler } = require("./middlewares/error.middleware.js");

const coreRoutes = require("./routes/core.routes.js");
const adminRoutes = require("./routes/admin.routes.js");

const app = express();

// Detrás del proxy del hosting (Render/Railway/etc.): necesario para que el
// rate-limit vea la IP real del cliente. Configurable con TRUST_PROXY.
app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 1));
app.disable("x-powered-by");

// API JSON pura: helmet con defaults, sin CSP de documentos HTML
app.use(helmet({ contentSecurityPolicy: false }));

// CORS
// - ALLOWED_ORIGINS (lista separada por comas) define exactamente qué
//   dominios pueden llamar a la API.
// - ALLOW_VERCEL_PREVIEWS=true mantiene el comportamiento anterior de aceptar
//   cualquier *.vercel.app (útil para previews; desactivalo en producción).
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  process.env.FRONTEND_URL,
  ...(process.env.ALLOWED_ORIGINS || "").split(","),
]
  .map((o) => (o || "").trim().replace(/\/+$/, ""))
  .filter(Boolean);
const allowVercelPreviews = process.env.ALLOW_VERCEL_PREVIEWS !== "false";

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const isAllowed =
        allowedOrigins.includes(origin) ||
        (allowVercelPreviews && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin));
      return callback(null, isAllowed);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "x-tenant-id",
      "x-tenant-slug",
    ],
  }),
);

app.use(express.json({ limit: "200kb" }));
app.use(express.urlencoded({ extended: false, limit: "200kb" }));

app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    service: "Core Deportivo SaaS API",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/v1", coreRoutes);
app.use("/api/v1/admin", adminRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "Recurso no encontrado" });
});

app.use(errorHandler);

module.exports = app;
