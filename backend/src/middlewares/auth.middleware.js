const crypto = require("crypto");
const jwt = require("jsonwebtoken");

/** Huella corta del hash de la contraseña (no revela nada de la contraseña). */
const passwordVersion = (hash) =>
  crypto.createHash("sha256").update(String(hash)).digest("base64url").slice(0, 12);
const pool = require("../config/db.js");

const parsePermissions = (raw) => {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }
  return raw;
};

/**
 * Verifica el JWT y recarga usuario y rol desde la base en cada request.
 * Así, desactivar un usuario o cambiarle el rol tiene efecto inmediato
 * (antes el token seguía valiendo con los permisos viejos hasta 12 h).
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      const error = new Error("Token de autenticación no proporcionado");
      error.statusCode = 401;
      throw error;
    }

    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    const [rows] = await pool.query(
      `SELECT u.id, u.tenant_id, u.is_active, u.password_hash, r.code AS role_code, r.permissions
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = ?
       LIMIT 1`,
      [decoded.userId],
    );

    const user = rows[0];
    // Contraseña cambiada después de iniciar sesión: la sesión ya no vale
    const passwordChanged = decoded.pv && decoded.pv !== passwordVersion(user?.password_hash);
    if (!user || !user.is_active || passwordChanged) {
      const error = new Error("Sesión inválida o usuario desactivado");
      error.statusCode = 401;
      throw error;
    }

    req.user = {
      userId: user.id,
      tenantId: user.tenant_id ?? null,
      roleCode: user.role_code,
      permissions: parsePermissions(user.permissions),
    };

    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError"
    ) {
      error.statusCode = 401;
      error.message = "Sesión inválida o expirada";
    }
    next(error);
  }
};

module.exports = { authenticate, parsePermissions, passwordVersion };
