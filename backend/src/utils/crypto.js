const crypto = require("crypto");

// Cifrado AES-256-GCM para secretos guardados en la base (tokens de Mercado
// Pago de cada club). Clave: MP_TOKEN_KEY = 32 bytes en base64
// (generala con: openssl rand -base64 32).
const PREFIX = "enc:v1:";

function getKey() {
  const raw = process.env.MP_TOKEN_KEY;
  if (!raw) return null;
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("MP_TOKEN_KEY debe ser de 32 bytes en base64");
  return key;
}

function encryptSecret(plain) {
  if (plain === null || plain === undefined) return null;
  const key = getKey();
  if (!key) throw new Error("Falta MP_TOKEN_KEY para cifrar credenciales");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(String(plain), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + Buffer.concat([iv, tag, enc]).toString("base64");
}

function decryptSecret(stored) {
  if (!stored) return null;
  // Valores viejos cargados a mano, sin cifrar
  if (!stored.startsWith(PREFIX)) return stored;
  const key = getKey();
  if (!key) throw new Error("Falta MP_TOKEN_KEY para leer credenciales");
  const buf = Buffer.from(stored.slice(PREFIX.length), "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const data = buf.subarray(28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

module.exports = { encryptSecret, decryptSecret };
