process.env.NODE_ENV = "test";
require("dotenv").config({ path: ".env.test", quiet: true });

const bcrypt = require("bcryptjs");

if (!process.env.DB_NAME || !/test/i.test(process.env.DB_NAME)) {
  throw new Error("Los tests requieren DB_NAME con 'test' en el nombre (base descartable)");
}

const app = require("../src/app.js");
const pool = require("../src/config/db.js");

/** Levanta la API en un puerto libre y devuelve un cliente HTTP mínimo. */
async function startServer() {
  const server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}/api/v1`;
  async function call(method, path, { token, body, headers = {}, form } = {}) {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: form || (body ? JSON.stringify(body) : undefined),
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, body: json };
  }
  return { server, call };
}

/** Crea un superadmin y un club con su administrador; devuelve tokens. */
async function createClub(call, key) {
  const run = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const hash = await bcrypt.hash("Super-Secret-1", 4);
  const superEmail = `super-${key}-${run}@test.local`;
  await pool.query(
    "INSERT INTO users (tenant_id, role_id, full_name, email, password_hash) VALUES (NULL, 1, 'Super Test', ?, ?)",
    [superEmail, hash],
  );
  const sLogin = await call("POST", "/auth/login", {
    body: { email: superEmail, password: "Super-Secret-1" },
  });
  const slug = `club-${key}-${run}`;
  const adminEmail = `admin-${key}-${run}@test.local`;
  const created = await call("POST", "/superadmin/tenants", {
    token: sLogin.body.data.token,
    body: {
      name: `Club ${key}`,
      shortName: key,
      slug,
      contactEmail: `${key}@test.local`,
      contactPhone: "3435000000",
      planTier: "full",
      flags: { hasCanteen: true },
      adminUser: { fullName: `Admin ${key}`, email: adminEmail, password: "Admin-Pass-1" },
    },
  });
  if (created.status !== 201) throw new Error(JSON.stringify(created.body));
  const login = await call("POST", "/auth/login", {
    body: { email: adminEmail, password: "Admin-Pass-1" },
  });
  return { id: created.body.data.id, slug, token: login.body.data.token, superToken: sLogin.body.data.token };
}

module.exports = { startServer, createClub, pool };
