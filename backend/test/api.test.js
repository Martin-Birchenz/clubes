/**
 * Tests de integración de la API contra una base MySQL/MariaDB real.
 *
 * Requieren una base DESCARTABLE con el esquema cargado (ver README):
 *   DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET
 * Nunca apuntes estos tests a producción: crean clubes, socios y ventas.
 */
process.env.NODE_ENV = "test";
require("dotenv").config({ path: ".env.test", quiet: true });

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const XLSX = require("xlsx");

if (!process.env.DB_NAME || !/test/i.test(process.env.DB_NAME)) {
  throw new Error("Los tests requieren DB_NAME con 'test' en el nombre (base descartable)");
}

const app = require("../src/app.js");
const pool = require("../src/config/db.js");
const { todayLocal } = require("../src/utils/dates.js");

let server;
let base;
const run = Date.now().toString(36);
const ctx = {};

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

const addMonths = (ymd, n) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
};

before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;

  // Superadmin de prueba (rol global id 1 del dump)
  const hash = await bcrypt.hash("Super-Secret-1", 4);
  ctx.superEmail = `super-${run}@test.local`;
  await pool.query(
    "INSERT INTO users (tenant_id, role_id, full_name, email, password_hash) VALUES (NULL, 1, 'Super Test', ?, ?)",
    [ctx.superEmail, hash],
  );
  const login = await call("POST", "/auth/login", {
    body: { email: ctx.superEmail, password: "Super-Secret-1" },
  });
  assert.equal(login.status, 200, JSON.stringify(login.body));
  ctx.superToken = login.body.data.token;

  // Dos clubes para probar aislamiento
  for (const key of ["A", "B"]) {
    const slug = `club-${key.toLowerCase()}-${run}`;
    const created = await call("POST", "/superadmin/tenants", {
      token: ctx.superToken,
      body: {
        name: `Club ${key} Test`,
        shortName: `Club ${key}`,
        slug,
        contactEmail: `club${key}@test.local`,
        contactPhone: "3435000000",
        planTier: "full",
        flags: { hasCanteen: true },
        adminUser: {
          fullName: `Admin ${key}`,
          email: `admin${key.toLowerCase()}-${run}@test.local`,
          password: "Admin-Pass-1",
        },
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const login2 = await call("POST", "/auth/login", {
      body: { email: `admin${key.toLowerCase()}-${run}@test.local`, password: "Admin-Pass-1" },
    });
    assert.equal(login2.status, 200);
    ctx[key] = { id: created.body.data.id, slug, token: login2.body.data.token };
  }
});

after(async () => {
  server?.close();
  await pool.end();
});

test("login rechaza credenciales inválidas sin revelar si el email existe", async () => {
  const r1 = await call("POST", "/auth/login", {
    body: { email: ctx.superEmail, password: "incorrecta" },
  });
  const r2 = await call("POST", "/auth/login", {
    body: { email: "no-existe@test.local", password: "incorrecta" },
  });
  assert.equal(r1.status, 401);
  assert.equal(r2.status, 401);
  assert.equal(r1.body.message, r2.body.message);
});

test("GET /admin/site devuelve el slug del club (antes 404)", async () => {
  const r = await call("GET", "/admin/site", { token: ctx.A.token });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.tenant.slug, ctx.A.slug);
});

test("guardar el sitio es parcial: no borra campos no enviados", async () => {
  let r = await call("PUT", "/admin/site-content", {
    token: ctx.A.token,
    body: { historyText: "Fundado por vecinos en 1944", heroSubtitle: "Nunca caminarás solo" },
  });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  r = await call("PUT", "/admin/site-content", {
    token: ctx.A.token,
    body: { whatsappSecretary: "3435111111" },
  });
  assert.equal(r.status, 200);
  const site = await call("GET", "/admin/site", { token: ctx.A.token });
  assert.equal(site.body.data.content.historyText, "Fundado por vecinos en 1944");
  assert.equal(site.body.data.content.whatsappSecretary, "3435111111");

  const bad = await call("PUT", "/admin/site-content", {
    token: ctx.A.token,
    body: { heroBannerUrl: "javascript:alert(1)" },
  });
  assert.equal(bad.status, 400);
});

test("bootstrap público no expone secretos del club", async () => {
  await pool.query("UPDATE tenant_config SET mp_access_token = 'APP_USR-SECRETO' WHERE tenant_id = ?", [ctx.A.id]);
  const r = await call("GET", `/public/c/${ctx.A.slug}/bootstrap`);
  assert.equal(r.status, 200);
  assert.ok(!JSON.stringify(r.body).includes("APP_USR-SECRETO"));
  assert.equal(r.body.data.institutional.historyText, "Fundado por vecinos en 1944");
});

test("alta, edición y cobro de socio con validación", async () => {
  const cats = await call("GET", "/admin/members/categories", { token: ctx.A.token });
  const activo = cats.body.data.find((c) => c.name === "Activo");
  ctx.activoCat = activo.id;

  const created = await call("POST", "/admin/members", {
    token: ctx.A.token,
    body: { firstName: "Ana", lastName: "Pérez", dni: "30.111.222", categoryId: activo.id, email: "" },
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.data.dni, "30111222");
  ctx.memberId = created.body.data.id;

  const dup = await call("POST", "/admin/members", {
    token: ctx.A.token,
    body: { firstName: "Otra", lastName: "Persona", dni: "30111222", categoryId: activo.id },
  });
  assert.equal(dup.status, 409);

  const edit = await call("PATCH", `/admin/members/${ctx.memberId}`, {
    token: ctx.A.token,
    body: { phone: "3435999999" },
  });
  assert.equal(edit.status, 200);
  assert.equal(edit.body.data.phone, "3435999999");
  assert.equal(edit.body.data.first_name, "Ana");

  // Meses negativos o importes negativos: rechazados
  for (const body of [
    { amount: 10000, monthsCovered: -3, paymentMethod: "efectivo" },
    { amount: -10, monthsCovered: 1, paymentMethod: "efectivo" },
    { amount: 10000, monthsCovered: 1, paymentMethod: "bitcoin" },
  ]) {
    const r = await call("POST", `/admin/members/${ctx.memberId}/payments`, { token: ctx.A.token, body });
    assert.equal(r.status, 400, JSON.stringify(body));
  }

  const pay = await call("POST", `/admin/members/${ctx.memberId}/payments`, {
    token: ctx.A.token,
    body: { amount: 10000, monthsCovered: 2, paymentMethod: "efectivo" },
  });
  assert.equal(pay.status, 201, JSON.stringify(pay.body));
  assert.equal(pay.body.data.newPaidUntil, addMonths(todayLocal(), 2));

  const detail = await call("GET", `/admin/members/${ctx.memberId}`, { token: ctx.A.token });
  assert.equal(detail.body.data.payments.length, 1);
  assert.equal(detail.body.data.status, "active");
  assert.equal(detail.body.data.paid_until, addMonths(todayLocal(), 2)); // sin corrimiento de día
});

test("la morosidad se deriva del vencimiento y la portería la respeta", async () => {
  const created = await call("POST", "/admin/members", {
    token: ctx.A.token,
    body: {
      firstName: "Beto",
      lastName: "Moroso",
      dni: "28999888",
      categoryId: ctx.activoCat,
      paidUntil: "2020-01-31",
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.status, "debtor");

  const debtors = await call("GET", "/admin/members?status=debtor", { token: ctx.A.token });
  assert.ok(debtors.body.data.some((m) => m.dni === "28999888"));

  const scan = await call("POST", "/admin/access/scan", {
    token: ctx.A.token,
    body: { code: "28.999.888" },
  });
  assert.equal(scan.status, 200);
  assert.equal(scan.body.data.granted, false);

  const okScan = await call("POST", "/admin/access/scan", {
    token: ctx.A.token,
    body: { code: "30111222" },
  });
  assert.equal(okScan.body.data.granted, true);

  const dash = await call("GET", "/admin/dashboard/summary", { token: ctx.A.token });
  assert.equal(Number(dash.body.data.members.debtor_count), 1);
  assert.equal(dash.body.data.monthlyFeesCollected, 10000);
});

test("aislamiento: un club no puede operar el punto de venta de otro", async () => {
  const posA = await call("GET", "/admin/pos", { token: ctx.A.token });
  ctx.posA = posA.body.data[0].id;

  const intrude = await call("POST", `/admin/pos/${ctx.posA}/open`, {
    token: ctx.B.token,
    body: { openingAmount: 0 },
  });
  assert.equal(intrude.status, 404);
  const intrude2 = await call("POST", `/admin/pos/${ctx.posA}/products`, {
    token: ctx.B.token,
    body: { name: "Gaseosa", price: 1000, stock: 10 },
  });
  assert.equal(intrude2.status, 404);
  const peek = await call("GET", `/admin/members/${ctx.memberId}`, { token: ctx.B.token });
  assert.equal(peek.status, 404);
});

test("cantina: ventas validadas, stock y caja consistentes", async () => {
  const open = await call("POST", `/admin/pos/${ctx.posA}/open`, {
    token: ctx.A.token,
    body: { openingAmount: 5000 },
  });
  assert.equal(open.status, 201, JSON.stringify(open.body));
  const regId = open.body.data.id;

  const prod = await call("POST", `/admin/pos/${ctx.posA}/products`, {
    token: ctx.A.token,
    body: { name: "Gaseosa 500", price: 1500, stock: 10 },
  });
  assert.equal(prod.status, 201);

  const neg = await call("POST", `/admin/pos/${ctx.posA}/sales`, {
    token: ctx.A.token,
    body: { items: [{ productId: prod.body.data.id, quantity: -5 }], paymentMethod: "efectivo" },
  });
  assert.equal(neg.status, 400);

  const sale = await call("POST", `/admin/pos/${ctx.posA}/sales`, {
    token: ctx.A.token,
    body: { items: [{ productId: prod.body.data.id, quantity: 2 }], paymentMethod: "efectivo" },
  });
  assert.equal(sale.status, 201);
  assert.equal(sale.body.data.totalAmount, 3000);

  const badExpense = await call("POST", "/admin/pos/expenses", {
    token: ctx.A.token,
    body: { registerId: regId, category: "Hielo", description: "Bolsa", amount: -100 },
  });
  assert.equal(badExpense.status, 400);

  const status = await call("GET", `/admin/pos/${ctx.posA}/status`, { token: ctx.A.token });
  assert.equal(status.body.data.products[0].stock, 8);
  assert.equal(Number(status.body.data.register.expected_cash), 8000);
});

test("turnos: rango horario inválido y superposición rechazados", async () => {
  const disc = await call("POST", "/admin/disciplines", {
    token: ctx.A.token,
    body: { name: "Pádel", slug: "padel" },
  });
  assert.equal(disc.status, 201);
  const fac = await call("POST", "/admin/facilities", {
    token: ctx.A.token,
    body: { disciplineId: disc.body.data.id, name: "Cancha 1", defaultPrice: 20000 },
  });
  assert.equal(fac.status, 201);
  const base = {
    facilityId: fac.body.data.id,
    clientName: "Juan",
    clientPhone: "3435000111",
    reservationDate: todayLocal(),
  };
  const inverted = await call("POST", "/admin/reservations", {
    token: ctx.A.token,
    body: { ...base, startTime: "20:00", endTime: "19:00" },
  });
  assert.equal(inverted.status, 400);

  const ok = await call("POST", "/admin/reservations", {
    token: ctx.A.token,
    body: { ...base, startTime: "19:00", endTime: "20:00" },
  });
  assert.equal(ok.status, 201, JSON.stringify(ok.body));
  const overlap = await call("POST", "/admin/reservations", {
    token: ctx.A.token,
    body: { ...base, startTime: "19:30", endTime: "20:30" },
  });
  assert.equal(overlap.status, 409);

  const badStatus = await call("PATCH", `/admin/reservations/${ok.body.data.id}`, {
    token: ctx.A.token,
    body: { status: "borrado" },
  });
  assert.equal(badStatus.status, 400);

  const avail = await call("GET", `/public/c/${ctx.A.slug}/bookings/availability`);
  assert.equal(avail.body.data.date, todayLocal());
  assert.equal(avail.body.data.occupiedSlots.length, 1);
});

test("importador: no pisa a otro socio por número de socio repetido", async () => {
  await call("PATCH", `/admin/members/${ctx.memberId}`, {
    token: ctx.A.token,
    body: { memberNumber: "100" },
  });
  const ws = XLSX.utils.json_to_sheet([
    { DNI: "40111222", Nombre: "Carla", Apellido: "Nueva", Socio: "100" },
    { DNI: "40333444", Nombre: "Diego", Apellido: "Nuevo", Socio: "101" },
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Padron");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  const form = new FormData();
  form.append("file", new Blob([buf]), "padron.xlsx");

  const r = await call("POST", "/admin/members/import", { token: ctx.A.token, form });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.data.imported, 1);
  assert.equal(r.body.data.failed, 1);

  const ana = await call("GET", `/admin/members/${ctx.memberId}`, { token: ctx.A.token });
  assert.equal(ana.body.data.first_name, "Ana"); // intacta
});

test("sesiones revocables: usuario desactivado pierde acceso al instante", async () => {
  await pool.query("UPDATE users SET is_active = 0 WHERE tenant_id = ?", [ctx.B.id]);
  const r = await call("GET", "/admin/site", { token: ctx.B.token });
  assert.equal(r.status, 401);
});

test("superadmin: estado de suscripción validado", async () => {
  const bad = await call("PATCH", `/superadmin/tenants/${ctx.B.id}/status`, {
    token: ctx.superToken,
    body: { subscriptionStatus: "gratis" },
  });
  assert.equal(bad.status, 400);
  const ok = await call("PATCH", `/superadmin/tenants/${ctx.B.id}/status`, {
    token: ctx.superToken,
    body: { subscriptionStatus: "suspended" },
  });
  assert.equal(ok.status, 200);
  const pub = await call("GET", `/public/c/${ctx.B.slug}/bootstrap`);
  assert.equal(pub.status, 404);
});

test("ids no numéricos en la URL devuelven 400", async () => {
  const r = await call("GET", "/admin/members/abc", { token: ctx.A.token });
  assert.equal(r.status, 400);
});

test("dashboard trae vencimientos y turnos del día; fondo del encabezado", async () => {
  const dash = await call("GET", "/admin/dashboard/summary", { token: ctx.A.token });
  assert.equal(dash.status, 200);
  assert.ok(Array.isArray(dash.body.data.expiringMembers));
  assert.equal(dash.body.data.upcomingReservations.length, 1);
  assert.equal(dash.body.data.upcomingReservations[0].start_time, "19:00");

  const site = await call("GET", "/admin/site", { token: ctx.A.token });
  const enabled = site.body.data.features.headerPattern;
  const save = await call("PUT", "/admin/site-content", {
    token: ctx.A.token,
    body: { headerPattern: "padel" },
  });
  if (enabled) {
    assert.equal(save.status, 200);
    const again = await call("GET", "/admin/site", { token: ctx.A.token });
    assert.equal(again.body.data.content.headerPattern, "padel");
  } else {
    // Sin la migración 002 se ignora sin romper
    assert.equal(save.status, 400);
    assert.equal(site.body.data.content.headerPattern, "liso");
  }
  const bad = await call("PUT", "/admin/site-content", {
    token: ctx.A.token,
    body: { headerPattern: "rugby" },
  });
  assert.equal(bad.status, 400);
});
