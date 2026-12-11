const { rateLimit } = require("express-rate-limit");

const message = (text) => ({ success: false, message: text });
const isTest = process.env.NODE_ENV === "test";

// Login: 10 intentos fallidos cada 15 min por IP (los exitosos no cuentan)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isTest ? 1000 : 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: message(
    "Demasiados intentos de ingreso. Esperá unos minutos y volvé a probar.",
  ),
});

// Consulta pública de socio por DNI: frena la enumeración del padrón
const memberLookupLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: isTest ? 1000 : 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: message(
    "Hiciste demasiadas consultas seguidas. Probá de nuevo en unos minutos.",
  ),
});

// Resto de endpoints públicos
const publicLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: isTest ? 10_000 : 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: message("Demasiadas solicitudes. Probá de nuevo en un momento."),
});

module.exports = { loginLimiter, memberLookupLimiter, publicLimiter };
