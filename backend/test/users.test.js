const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startServer, createClub, pool } = require("./helpers.js");

let server;
let call;
const ctx = {};
const login = (email, password) => call("POST", "/auth/login", { body: { email, password } });

before(async () => {
  ({ server, call } = await startServer());
  ctx.club = await createClub(call, "usuarios");
  ctx.other = await createClub(call, "usuarios2");
  const [[admin]] = await pool.query("SELECT id, email FROM users WHERE tenant_id = ? LIMIT 1", [ctx.club.id]);
  ctx.adminId = admin.id;
  ctx.adminEmail = admin.email;
});

after(async () => {
  server?.close();
  await pool.end();
});

test("los roles del club incluyen portería (también en clubes viejos)", async () => {
  await pool.query("DELETE FROM roles WHERE tenant_id = ? AND code = 'porteria'", [ctx.club.id]);
  const r = await call("GET", "/admin/roles", { token: ctx.club.token });
  assert.equal(r.status, 200);
  const codes = r.body.data.map((x) => x.code);
  assert.deepEqual(codes, ["club_admin", "secretaria", "tesoreria", "cantina", "porteria", "profesor"]);
  ctx.roles = Object.fromEntries(r.body.data.map((x) => [x.code, x.id]));
});

test("crear un usuario de cantina: entra y sólo ve su módulo", async () => {
  const email = `cantina-${Date.now()}@test.local`;
  const weak = await call("POST", "/admin/users", {
    token: ctx.club.token,
    body: { fullName: "Pepe Cantina", email, roleId: ctx.roles.cantina, password: "1234" },
  });
  assert.equal(weak.status, 400);
  const r = await call("POST", "/admin/users", {
    token: ctx.club.token,
    body: { fullName: "Pepe Cantina", email, roleId: ctx.roles.cantina, password: "cantina2026" },
  });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  ctx.cantinaId = r.body.data.id;
  ctx.cantinaEmail = email;
  const dup = await call("POST", "/admin/users", {
    token: ctx.club.token,
    body: { fullName: "Otro", email, roleId: ctx.roles.cantina, password: "cantina2026" },
  });
  assert.equal(dup.status, 409);

  const l = await login(email, "cantina2026");
  assert.equal(l.status, 200);
  ctx.cantinaToken = l.body.data.token;
  assert.equal((await call("GET", "/admin/pos", { token: ctx.cantinaToken })).status, 200);
  assert.equal((await call("GET", "/admin/members", { token: ctx.cantinaToken })).status, 403);
  assert.equal((await call("GET", "/admin/users", { token: ctx.cantinaToken })).status, 403);
});

test("no se puede usar un rol de otro club", async () => {
  const roles = await call("GET", "/admin/roles", { token: ctx.other.token });
  const r = await call("POST", "/admin/users", {
    token: ctx.club.token,
    body: { fullName: "Intruso", email: `x-${Date.now()}@test.local`, roleId: roles.body.data[0].id, password: "clave2026x" },
  });
  assert.equal(r.status, 400);
});

test("cambiar de rol tiene efecto inmediato y desactivar corta el acceso", async () => {
  const r = await call("PATCH", `/admin/users/${ctx.cantinaId}`, {
    token: ctx.club.token,
    body: { roleId: ctx.roles.secretaria },
  });
  assert.equal(r.status, 200);
  assert.equal((await call("GET", "/admin/members", { token: ctx.cantinaToken })).status, 200);
  await call("PATCH", `/admin/users/${ctx.cantinaId}`, { token: ctx.club.token, body: { isActive: false } });
  assert.equal((await call("GET", "/admin/members", { token: ctx.cantinaToken })).status, 401);
  await call("PATCH", `/admin/users/${ctx.cantinaId}`, { token: ctx.club.token, body: { isActive: true } });
});

test("resetear la contraseña cierra las sesiones abiertas", async () => {
  const before = await login(ctx.cantinaEmail, "cantina2026");
  const tok = before.body.data.token;
  const r = await call("POST", `/admin/users/${ctx.cantinaId}/password`, {
    token: ctx.club.token,
    body: { password: "nueva2026x" },
  });
  assert.equal(r.status, 200);
  assert.equal((await call("GET", "/admin/members", { token: tok })).status, 401);
  assert.equal((await login(ctx.cantinaEmail, "nueva2026x")).status, 200);
});

test("cada usuario cambia su propia contraseña con la actual", async () => {
  const l = await login(ctx.cantinaEmail, "nueva2026x");
  const t = l.body.data.token;
  const bad = await call("POST", "/auth/change-password", {
    token: t,
    body: { currentPassword: "equivocada", newPassword: "otra2026xx" },
  });
  assert.equal(bad.status, 400);
  const ok = await call("POST", "/auth/change-password", {
    token: t,
    body: { currentPassword: "nueva2026x", newPassword: "otra2026xx" },
  });
  assert.equal(ok.status, 200);
  assert.equal((await login(ctx.cantinaEmail, "otra2026xx")).status, 200);
});

test("el club nunca se queda sin administrador", async () => {
  const self = await call("PATCH", `/admin/users/${ctx.adminId}`, {
    token: ctx.club.token,
    body: { isActive: false },
  });
  assert.equal(self.status, 409);
  // Un segundo admin intenta degradar al único otro admin activo -> permitido sólo si queda alguno
  const second = await call("POST", "/admin/users", {
    token: ctx.club.token,
    body: { fullName: "Admin 2", email: `admin2-${Date.now()}@test.local`, roleId: ctx.roles.club_admin, password: "admin2026x" },
  });
  const l2 = await login(second.body.data.email, "admin2026x");
  const demote = await call("PATCH", `/admin/users/${ctx.adminId}`, {
    token: l2.body.data.token,
    body: { roleId: ctx.roles.secretaria },
  });
  assert.equal(demote.status, 200, "queda admin 2");
  const last = await call("PATCH", `/admin/users/${ctx.adminId}`, {
    token: l2.body.data.token,
    body: { roleId: ctx.roles.club_admin },
  });
  assert.equal(last.status, 200);
  const removeLast = await call("PATCH", `/admin/users/${second.body.data.id}`, {
    token: ctx.club.token,
    body: { isActive: false },
  });
  assert.equal(removeLast.status, 200, "queda el admin original");
});

test("el inicio no le muestra la recaudación a cantina", async () => {
  const l = await login(ctx.cantinaEmail, "otra2026xx");
  await call("PATCH", `/admin/users/${ctx.cantinaId}`, { token: ctx.club.token, body: { roleId: ctx.roles.cantina } });
  const d = await call("GET", "/admin/dashboard/summary", { token: l.body.data.token });
  assert.equal(d.status, 200);
  assert.equal(d.body.data.monthlyFeesCollected, undefined);
  assert.equal(d.body.data.expiringMembers, undefined);
  assert.ok(d.body.data.canteen);
  const a = await call("GET", "/admin/dashboard/summary", { token: ctx.club.token });
  assert.equal(typeof a.body.data.monthlyFeesCollected, "number");
});
