const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startServer, createClub, pool } = require("./helpers.js");

let server;
let call;
const ctx = {};

before(async () => {
  ({ server, call } = await startServer());
  ctx.club = await createClub(call, "carnet");
  ctx.other = await createClub(call, "carnet2");
  const cats = await call("GET", "/admin/members/categories", { token: ctx.club.token });
  const m = await call("POST", "/admin/members", {
    token: ctx.club.token,
    body: { firstName: "Lucía", lastName: "Romero", dni: "30999888", categoryId: cats.body.data[0].id },
  });
  ctx.member = m.body.data;
});

after(async () => {
  server?.close();
  await pool.end();
});

const unlock = (code, slug = ctx.club.slug) =>
  call("POST", `/public/c/${slug}/members/30999888/card`, { body: { code } });

test("con DNI solo se ve el estado de cuota, no el QR", async () => {
  const r = await call("GET", `/public/c/${ctx.club.slug}/members/30999888`);
  assert.equal(r.status, 200);
  assert.equal(r.body.data.cardProtected, true);
  assert.equal(r.body.data.qr_token, undefined);
  assert.ok(!JSON.stringify(r.body).includes(ctx.member.qr_token));
  const boot = await call("GET", `/public/c/${ctx.club.slug}/bootstrap`);
  assert.equal(boot.body.data.flags.cardProtected, true);
});

test("sin código generado no se puede abrir el carnet", async () => {
  assert.equal((await unlock("123456")).status, 401);
});

test("código correcto: muestra el QR y el celular queda recordado", async () => {
  const g = await call("POST", `/admin/members/${ctx.member.id}/card-code`, { token: ctx.club.token });
  assert.equal(g.status, 201);
  assert.match(g.body.data.code, /^\d{6}$/);
  ctx.code = g.body.data.code;
  const [[row]] = await pool.query("SELECT card_code_hash FROM members WHERE id = ?", [ctx.member.id]);
  assert.notEqual(row.card_code_hash, ctx.code, "nunca se guarda el código");

  const wrong = await unlock(ctx.code === "000000" ? "111111" : "000000");
  assert.equal(wrong.status, 401);
  const ok = await unlock(ctx.code);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.member.qr_token, ctx.member.qr_token);
  ctx.cardToken = ok.body.data.cardToken;

  const again = await call("POST", `/public/c/${ctx.club.slug}/my-card`, { body: { cardToken: ctx.cardToken } });
  assert.equal(again.status, 200);
  assert.equal(again.body.data.member.qr_token, ctx.member.qr_token);

  const foreign = await call("POST", `/public/c/${ctx.other.slug}/my-card`, { body: { cardToken: ctx.cardToken } });
  assert.equal(foreign.status, 401, "el token no sirve en otro club");
});

test("código nuevo invalida el anterior y los celulares recordados", async () => {
  const g = await call("POST", `/admin/members/${ctx.member.id}/card-code`, { token: ctx.club.token });
  if (g.body.data.code !== ctx.code) assert.equal((await unlock(ctx.code)).status, 401);
  const old = await call("POST", `/public/c/${ctx.club.slug}/my-card`, { body: { cardToken: ctx.cardToken } });
  assert.equal(old.status, 401);
  ctx.code = g.body.data.code;
});

test("se bloquea tras varios intentos fallidos", async () => {
  const bad = ctx.code === "999999" ? "888888" : "999999";
  for (let i = 0; i < 8; i++) await unlock(bad);
  const locked = await unlock(ctx.code);
  assert.equal(locked.status, 429);
});
