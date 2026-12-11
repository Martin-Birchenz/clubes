const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const pool = require("../config/db.js");
const { hasColumn } = require("../utils/schemaCaps.js");
const { httpError } = require("../utils/httpError.js");

const MAX_ATTEMPTS = 8;
const LOCK_MINUTES = 30;

// El código se guarda como HMAC con un secreto del servidor: si se filtrara la
// base, los códigos de 6 dígitos no se pueden probar sin ese secreto.
const hashCode = (memberId, code) =>
  crypto
    .createHmac("sha256", process.env.CARD_CODE_SECRET || process.env.JWT_SECRET)
    .update(`${memberId}:${code}`)
    .digest("hex");

class MemberCardService {
  async isEnabled() {
    return hasColumn("members", "card_code_hash");
  }

  /** Secretaría genera un código nuevo (invalida el anterior y los celulares recordados). */
  async generateCode(tenantId, memberId) {
    if (!(await this.isEnabled())) {
      throw httpError(409, "Falta aplicar la actualización de base de datos 005 (código de carnet)");
    }
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    const [res] = await pool.query(
      `UPDATE members SET card_code_hash = ?, card_code_version = card_code_version + 1,
         card_failed_attempts = 0, card_locked_until = NULL
       WHERE id = ? AND tenant_id = ?`,
      [hashCode(memberId, code), memberId, tenantId],
    );
    if (res.affectedRows === 0) throw httpError(404, "Socio no encontrado en este club");
    return code;
  }

  /** Valida DNI + código y devuelve un token para que el celular lo recuerde. */
  async unlock(tenantId, dni, code) {
    const [rows] = await pool.query(
      `SELECT id, qr_token, card_code_hash, card_code_version, card_failed_attempts,
              card_locked_until > UTC_TIMESTAMP() AS locked
       FROM members WHERE tenant_id = ? AND dni = ? LIMIT 1`,
      [tenantId, dni],
    );
    const m = rows[0];
    // Mismo mensaje si no existe o no tiene código: no revela socios
    const generic = httpError(401, "DNI o código incorrecto");
    if (!m || !m.card_code_hash) throw generic;
    if (Number(m.locked) === 1) {
      throw httpError(429, "Demasiados intentos. Probá de nuevo en 30 minutos o pedí un código nuevo en secretaría.");
    }
    const expected = Buffer.from(m.card_code_hash, "hex");
    const given = Buffer.from(hashCode(m.id, String(code)), "hex");
    if (!crypto.timingSafeEqual(expected, given)) {
      const attempts = m.card_failed_attempts + 1;
      await pool.query(
        `UPDATE members SET card_failed_attempts = ?,
           card_locked_until = IF(? >= ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? MINUTE), card_locked_until)
         WHERE id = ?`,
        [attempts >= MAX_ATTEMPTS ? 0 : attempts, attempts, MAX_ATTEMPTS, LOCK_MINUTES, m.id],
      );
      throw generic;
    }
    await pool.query("UPDATE members SET card_failed_attempts = 0 WHERE id = ?", [m.id]);
    const cardToken = jwt.sign(
      { p: "card", tid: tenantId, mid: m.id, v: m.card_code_version },
      process.env.JWT_SECRET,
      { expiresIn: "365d", algorithm: "HS256" },
    );
    return { memberId: m.id, qrToken: m.qr_token, cardToken };
  }

  /** Celular recordado: devuelve el id del socio si el token sigue vigente. */
  async verifyToken(tenantId, cardToken) {
    let payload;
    try {
      payload = jwt.verify(String(cardToken || ""), process.env.JWT_SECRET, { algorithms: ["HS256"] });
    } catch {
      throw httpError(401, "Tu sesión del carnet venció. Ingresá de nuevo con tu código.");
    }
    if (payload.p !== "card" || payload.tid !== tenantId) throw httpError(401, "Carnet inválido");
    const [rows] = await pool.query(
      "SELECT id FROM members WHERE id = ? AND tenant_id = ? AND card_code_version = ?",
      [payload.mid, tenantId, payload.v],
    );
    if (!rows[0]) throw httpError(401, "El club generó un código nuevo. Ingresá con el código actualizado.");
    return payload.mid;
  }
}

module.exports = new MemberCardService();
