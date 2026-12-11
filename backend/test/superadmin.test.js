const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startServer, createClub, pool } = require("./helpers.js");
const { todayLocal } = require("../src/utils/dates.js");

let server;
let call;
const ctx = {};

before(async () => {
  ({ server, call } = await startServer());
  ctx.club = await createClub(call, "borrar");
  ctx.keep = await createClub(call, "queda");
  const t = ctx.club.token;
  // Club con datos en casi todas las tablas
  const cats = await call("GET", "/admin/members/categories", { token: t });
  const m = await call("POST", "/admin/members", {
    token: t,
    body: { firstName: "Ana", lastName: "Prueba", dni: "20111222", categoryId: cats.body.data[0].id },
  });
  await call("POST", `/admin/members/${m.body.data.id}/payments`, {
    token: t,
    body: { amount: 10000, monthsCovered: 1, paymentMethod: "efectivo" },
  });
  await call("POST", "/admin/access/scan", { token: t, body: { code: "20111222" } });
  const d = await call("POST", "/admin/disciplines", { token: t, body: { name: "Fútbol", slug: "futbol" } });
  const f = await call("POST", "/admin/facilities", {
    token: t,
    body: { disciplineId: d.body.data.id, name: "Cancha", defaultPrice: 1000 },
  });
  await call("PUT", `/admin/facilities/${f.body.data.id}/config`, {
    token: t,
    body: { slotMinutes: 60, stepMinutes: 60, hours: [{ weekday: 1, open: "10:00", close: "12:00" }] },
  });
  await call("POST", "/admin/reservation-series", {
    token: t,
    body: {
      facilityId: f.body.data.id,
      clientName: "Fijo",
      clientPhone: "3435000000",
      startDate: todayLocal(),
      startTime: "10:00",
      endTime: "11:00",
      weeks: 2,
    },
  });
  const pos = await call("GET", "/admin/pos", { token: t });
  const posId = pos.body.data[0].id;
  await call("POST", `/admin/pos/${posId}/open`, { token: t, body: { openingAmount: 0 } });
  const p = await call("POST", `/admin/pos/${posId}/products`, { token: t, body: { name: "Agua", price: 500, stock: 5 } });
  await call("POST", `/admin/pos/${posId}/sales`, {
    token: t,
    body: { items: [{ productId: p.body.data.id, quantity: 1 }], paymentMethod: "efectivo" },
  });
  await call("POST", "/admin/faqs", { token: t, body: { question: "¿Prueba?", answer: "Sí" } });
});

after(async () => {
  server?.close();
  await pool.end();
});

const del = (id, confirmSlug, token = ctx.club.superToken) =>
  call("DELETE", `/superadmin/tenants/${id}`, { token, body: { confirmSlug } });

test("no se puede borrar un club activo ni sin confirmar el identificador", async () => {
  await call("PATCH", `/superadmin/tenants/${ctx.club.id}/status`, {
    token: ctx.club.superToken,
    body: { subscriptionStatus: "active" },
  });
  assert.equal((await del(ctx.club.id, ctx.club.slug)).status, 409);
  await call("PATCH", `/superadmin/tenants/${ctx.club.id}/status`, {
    token: ctx.club.superToken,
    body: { subscriptionStatus: "suspended" },
  });
  assert.equal((await del(ctx.club.id, "otro-texto")).status, 400);
  assert.equal((await del(ctx.club.id, ctx.club.slug, ctx.club.token)).status, 403, "un admin de club no puede");
});

test("borrar un club suspendido elimina todos sus datos y no toca a los demás", async () => {
  const r = await del(ctx.club.id, ctx.club.slug);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  for (const table of ["tenants", "users", "members", "member_payments", "reservations", "pos_sales", "roles"]) {
    const col = table === "tenants" ? "id" : "tenant_id";
    const [[row]] = await pool.query(`SELECT COUNT(*) AS n FROM ${table} WHERE ${col} = ?`, [ctx.club.id]);
    assert.equal(Number(row.n), 0, table);
  }
  const keep = await call("GET", "/admin/site", { token: ctx.keep.token });
  assert.equal(keep.status, 200);
  assert.equal((await del(ctx.club.id, ctx.club.slug)).status, 404);
});
