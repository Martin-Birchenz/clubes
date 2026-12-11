/**
 * Mercado Pago contra un simulador local de su API: vinculación OAuth,
 * cobro de cuotas, seña de turnos, notificaciones e idempotencia.
 */
const http = require("node:http");
const crypto = require("node:crypto");
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

// Configuración de plataforma (antes de cargar la app)
process.env.MP_CLIENT_ID = "123456";
process.env.MP_CLIENT_SECRET = "secreto-app";
process.env.MP_TOKEN_KEY = crypto.randomBytes(32).toString("base64");
process.env.PUBLIC_API_URL = "https://api.sportcore.test";
process.env.FRONTEND_URL = "https://app.sportcore.test";

const { startServer, createClub, pool } = require("./helpers.js");
const { todayLocal } = require("../src/utils/dates.js");

// ── Simulador de la API de Mercado Pago ──────────────────────────────
const fake = { preferences: [], payments: {} };
const mpServer = http.createServer(async (req, res) => {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  const url = new URL(req.url, "http://x");
  const send = (code, obj) => {
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify(obj));
  };
  if (req.method === "POST" && url.pathname === "/oauth/token") {
    if (body.client_secret !== "secreto-app" || body.code !== "TG-codigo") return send(400, { message: "invalid_grant" });
    return send(200, {
      access_token: "APP_USR-token-del-club",
      refresh_token: "TG-refresh",
      user_id: 998877,
      expires_in: 15552000,
      public_key: "APP_USR-public",
    });
  }
  if (req.headers.authorization !== "Bearer APP_USR-token-del-club") return send(401, { message: "unauthorized" });
  if (req.method === "POST" && url.pathname === "/checkout/preferences") {
    fake.preferences.push(body);
    return send(201, { id: `pref-${fake.preferences.length}`, init_point: `https://mp.test/checkout/${fake.preferences.length}` });
  }
  const m = url.pathname.match(/^\/v1\/payments\/(\d+)$/);
  if (req.method === "GET" && m) {
    return fake.payments[m[1]] ? send(200, fake.payments[m[1]]) : send(404, { message: "not found" });
  }
  if (req.method === "GET" && url.pathname === "/v1/payments/search") {
    const ref = url.searchParams.get("external_reference");
    return send(200, { results: Object.values(fake.payments).filter((p) => p.external_reference === ref) });
  }
  return send(404, { message: "no route" });
});

let server;
let call;
const ctx = {};
let nextPaymentId = 5000;
function fakePayment(reference, amount, status = "approved") {
  const id = String(nextPaymentId++);
  fake.payments[id] = { id: Number(id), status, external_reference: reference, transaction_amount: amount, currency_id: "ARS" };
  return id;
}
const lastPref = () => fake.preferences.at(-1);
const refOf = (pref) => pref.external_reference;

before(async () => {
  await new Promise((r) => mpServer.listen(0, r));
  process.env.MP_API_BASE = `http://127.0.0.1:${mpServer.address().port}`;
  process.env.MP_AUTH_BASE = "https://auth.mp.test";
  ({ server, call } = await startServer());
  ctx.club = await createClub(call, "pagos");
  ctx.other = await createClub(call, "otro");
});

after(async () => {
  server?.close();
  mpServer.close();
  await pool.end();
});

test("vincular la cuenta del club por OAuth y guardar el token cifrado", async () => {
  const st = await call("GET", "/admin/mercadopago", { token: ctx.club.token });
  assert.equal(st.body.data.connected, false);
  assert.equal(st.body.data.configured, true);

  const c = await call("POST", "/admin/mercadopago/connect", { token: ctx.club.token });
  assert.equal(c.status, 200);
  const authUrl = new URL(c.body.data.url);
  assert.equal(authUrl.origin, "https://auth.mp.test");
  assert.equal(authUrl.searchParams.get("client_id"), "123456");
  assert.equal(authUrl.searchParams.get("redirect_uri"), "https://api.sportcore.test/api/v1/mercadopago/oauth/callback");
  const state = authUrl.searchParams.get("state");

  const base = server.address().port;
  const forged = await fetch(`http://127.0.0.1:${base}/api/v1/mercadopago/oauth/callback?code=TG-codigo&state=falso`, { redirect: "manual" });
  assert.match(forged.headers.get("location"), /mp=invalid$/);

  const cb = await fetch(`http://127.0.0.1:${base}/api/v1/mercadopago/oauth/callback?code=TG-codigo&state=${encodeURIComponent(state)}`, { redirect: "manual" });
  assert.equal(cb.status, 302);
  assert.equal(cb.headers.get("location"), "https://app.sportcore.test/admin/sitio?mp=ok");

  const [[cfg]] = await pool.query("SELECT mp_access_token, mp_user_id FROM tenant_config WHERE tenant_id = ?", [ctx.club.id]);
  assert.match(cfg.mp_access_token, /^enc:v1:/);
  assert.ok(!cfg.mp_access_token.includes("token-del-club"));
  assert.equal(cfg.mp_user_id, "998877");

  const boot = await call("GET", `/public/c/${ctx.club.slug}/bootstrap`);
  assert.equal(boot.body.data.flags.onlinePayments, true);
  assert.ok(!JSON.stringify(boot.body).includes("token-del-club"));
});

test("cuota online: el socio paga 2 meses y se acredita una sola vez", async () => {
  const cats = await call("GET", "/admin/members/categories", { token: ctx.club.token });
  const activo = cats.body.data.find((c) => c.name === "Activo");
  const m = await call("POST", "/admin/members", {
    token: ctx.club.token,
    body: { firstName: "Paula", lastName: "Online", dni: "33444555", categoryId: activo.id },
  });
  ctx.memberId = m.body.data.id;

  const co = await call("POST", `/public/c/${ctx.club.slug}/members/33.444.555/checkout`, { body: { months: 2 } });
  assert.equal(co.status, 201, JSON.stringify(co.body));
  assert.equal(co.body.data.amount, 20000);
  assert.match(co.body.data.initPoint, /^https:\/\/mp\.test\/checkout\//);
  const pref = lastPref();
  assert.equal(pref.items[0].unit_price, 20000);
  assert.match(pref.notification_url, new RegExp(`/api/v1/mercadopago/webhook\\?t=${ctx.club.id}`));
  assert.equal(pref.auto_return, "approved");

  const payId = fakePayment(refOf(pref), 20000);
  const hook = (q) => call("POST", `/mercadopago/webhook?${q}`, { body: { type: "payment", data: { id: payId } } });
  const r1 = await hook(`t=${ctx.club.id}&type=payment&data.id=${payId}`);
  assert.equal(r1.status, 200);
  assert.equal(r1.body.result.applied, true);
  await hook(`t=${ctx.club.id}&type=payment&data.id=${payId}`); // reintento de MP

  const detail = await call("GET", `/admin/members/${ctx.memberId}`, { token: ctx.club.token });
  assert.equal(detail.body.data.payments.length, 1, "no se duplica");
  assert.equal(detail.body.data.payments[0].payment_method, "mercadopago");
  const expected = new Date(`${todayLocal()}T12:00:00Z`);
  expected.setUTCMonth(expected.getUTCMonth() + 2);
  assert.equal(detail.body.data.paid_until, expected.toISOString().slice(0, 10));

  const st = await call("GET", `/public/c/${ctx.club.slug}/payments/${refOf(pref)}`);
  assert.equal(st.body.data.status, "approved");
  assert.equal(st.body.data.paidUntil, detail.body.data.paid_until);
});

test("un pago por menos plata no se acredita", async () => {
  await call("POST", `/public/c/${ctx.club.slug}/members/33444555/checkout`, { body: { months: 1 } });
  const pref = lastPref();
  const payId = fakePayment(refOf(pref), 100);
  const r = await call("POST", `/mercadopago/webhook?t=${ctx.club.id}&type=payment&data.id=${payId}`, { body: {} });
  assert.equal(r.body.result.applied, false);
  const detail = await call("GET", `/admin/members/${ctx.memberId}`, { token: ctx.club.token });
  assert.equal(detail.body.data.payments.length, 1);
});

test("otro club no puede acreditarse un pago ajeno", async () => {
  await call("POST", `/public/c/${ctx.club.slug}/members/33444555/checkout`, { body: { months: 1 } });
  const payId = fakePayment(refOf(lastPref()), 10000);
  // Notificación dirigida al otro club: no tiene MP vinculado -> error y no aplica
  const r = await call("POST", `/mercadopago/webhook?t=${ctx.other.id}&type=payment&data.id=${payId}`, { body: {} });
  assert.notEqual(r.body.result?.applied, true);
  const [[op]] = await pool.query("SELECT status FROM online_payments WHERE reference = ?", [refOf(lastPref())]);
  assert.equal(op.status, "pending");
});

test("firma de notificaciones: se rechaza una firma inválida", async () => {
  process.env.MP_WEBHOOK_SECRET = "firma-secreta";
  try {
    const bad = await call("POST", `/mercadopago/webhook?t=${ctx.club.id}&type=payment&data.id=1`, {
      body: {},
      headers: { "x-signature": "ts=1,v1=abc", "x-request-id": "req-1" },
    });
    assert.equal(bad.status, 401);
    const ts = "1765000000";
    const v1 = crypto.createHmac("sha256", "firma-secreta").update(`id:1;request-id:req-2;ts:${ts};`).digest("hex");
    const good = await call("POST", `/mercadopago/webhook?t=${ctx.club.id}&type=payment&data.id=1`, {
      body: {},
      headers: { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": "req-2" },
    });
    assert.notEqual(good.status, 401);
  } finally {
    delete process.env.MP_WEBHOOK_SECRET;
  }
});

test("seña online: aparta el turno, se confirma al pagar y se libera si se rechaza", async () => {
  const t = ctx.club.token;
  const disc = await call("POST", "/admin/disciplines", { token: t, body: { name: "Fútbol 5", slug: "futbol-5" } });
  const fac = await call("POST", "/admin/facilities", {
    token: t,
    body: { disciplineId: disc.body.data.id, name: "Cancha 1", defaultPrice: 30000 },
  });
  const facilityId = fac.body.data.id;
  const all = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, open: "08:00", close: "23:00" }));
  await call("PUT", `/admin/facilities/${facilityId}/config`, {
    token: t,
    body: { slotMinutes: 60, stepMinutes: 60, depositAmount: 10000, hours: all },
  });
  const d = new Date(`${todayLocal()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 3);
  const date = d.toISOString().slice(0, 10);
  const slotAt = async (start) => {
    const r = await call("GET", `/public/c/${ctx.club.slug}/bookings/slots?date=${date}`);
    return r.body.data.facilities[0].slots.find((s) => s.start === start);
  };
  const book = (start, end) =>
    call("POST", `/public/c/${ctx.club.slug}/bookings/checkout`, {
      body: { facilityId, date, start, end, clientName: "Juan Web", clientPhone: "3435123456" },
    });

  // 1) Pago aprobado
  const co = await book("20:00", "21:00");
  assert.equal(co.status, 201, JSON.stringify(co.body));
  assert.equal(co.body.data.amount, 10000);
  assert.equal(lastPref().binary_mode, true);
  assert.equal((await slotAt("20:00")).available, false, "apartado mientras paga");
  assert.equal((await book("20:00", "21:00")).status, 409, "no se puede apartar dos veces");

  const payId = fakePayment(co.body.data.reference, 10000);
  const st = await call("GET", `/public/c/${ctx.club.slug}/payments/${co.body.data.reference}?payment_id=${payId}`);
  assert.equal(st.body.data.status, "approved");
  assert.equal(st.body.data.reservation.status, "confirmed");
  const [[resv]] = await pool.query(
    "SELECT status, deposit_paid, payment_status FROM reservations WHERE tenant_id = ? AND start_time = '20:00:00' AND reservation_date = ?",
    [ctx.club.id, date],
  );
  assert.deepEqual([resv.status, Number(resv.deposit_paid), resv.payment_status], ["confirmed", 10000, "partial"]);

  // 2) Pago rechazado: se libera
  const co2 = await book("18:00", "19:00");
  const rej = fakePayment(co2.body.data.reference, 10000, "rejected");
  await call("POST", `/mercadopago/webhook?t=${ctx.club.id}&type=payment&data.id=${rej}`, { body: {} });
  assert.equal((await slotAt("18:00")).available, true);

  // 3) Plazo vencido sin pagar: se libera solo
  const co3 = await book("15:00", "16:00");
  assert.equal(co3.status, 201);
  await pool.query(
    "UPDATE reservations SET hold_expires_at = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 MINUTE) WHERE tenant_id = ? AND start_time = '15:00:00'",
    [ctx.club.id],
  );
  assert.equal((await slotAt("15:00")).available, true);
});
