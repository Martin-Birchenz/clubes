const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startServer, createClub, pool } = require("./helpers.js");
const { todayLocal } = require("../src/utils/dates.js");

let server;
let call;
const ctx = {};
const plus = (n) => {
  const d = new Date(`${todayLocal()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

before(async () => {
  ({ server, call } = await startServer());
  ctx.club = await createClub(call, "avisos");
  const t = ctx.club.token;
  const cats = await call("GET", "/admin/members/categories", { token: t });
  const activo = cats.body.data.find((c) => c.name === "Activo").id;
  const vitalicio = cats.body.data.find((c) => c.is_exempt).id;
  const mk = async (dni, paidUntil, categoryId = activo, status) => {
    const r = await call("POST", "/admin/members", {
      token: t,
      body: { firstName: "Socio", lastName: `Prueba ${dni}`, dni, categoryId, paidUntil, phone: "3435000000", ...(status ? { status } : {}) },
    });
    return r.body.data.id;
  };
  ctx.soon = await mk("40000001", plus(3));
  ctx.later = await mk("40000002", plus(20));
  ctx.late = await mk("40000003", plus(-10));
  ctx.exempt = await mk("40000004", plus(2), vitalicio);
  const susp = await mk("40000005", plus(2));
  await call("PATCH", `/admin/members/${susp}`, { token: t, body: { status: "suspended" } });
});

after(async () => {
  server?.close();
  await pool.end();
});

test("lista los que vencen en 7 días y los morosos, sin exentos ni suspendidos", async () => {
  const exp = await call("GET", "/admin/notices?kind=expiring", { token: ctx.club.token });
  assert.deepEqual(exp.body.data.members.map((m) => m.id), [ctx.soon]);
  const over = await call("GET", "/admin/notices?kind=overdue", { token: ctx.club.token });
  assert.deepEqual(over.body.data.members.map((m) => m.id), [ctx.late]);
  assert.equal(Number(over.body.data.members[0].days_overdue), 10);
});

test("marcar avisado queda registrado y se reinicia con el próximo vencimiento", async () => {
  const t = ctx.club.token;
  const r = await call("POST", "/admin/notices/sent", { token: t, body: { memberId: ctx.soon, kind: "expiring" } });
  assert.equal(r.body.data.tracked, true);
  await call("POST", "/admin/notices/sent", { token: t, body: { memberId: ctx.soon, kind: "expiring" } }); // repetido
  let exp = await call("GET", "/admin/notices?kind=expiring", { token: t });
  assert.ok(exp.body.data.members[0].notified_at);

  // Paga un mes: el nuevo vencimiento cae fuera de los 7 días -> ya no aparece
  await call("POST", `/admin/members/${ctx.soon}/payments`, {
    token: t,
    body: { amount: 10000, monthsCovered: 1, paymentMethod: "efectivo" },
  });
  exp = await call("GET", "/admin/notices?kind=expiring", { token: t });
  assert.equal(exp.body.data.members.length, 0);
});

test("otro club no puede marcar socios ajenos", async () => {
  const other = await createClub(call, "avisos2");
  const r = await call("POST", "/admin/notices/sent", { token: other.token, body: { memberId: ctx.late, kind: "overdue" } });
  assert.equal(r.status, 404);
});
