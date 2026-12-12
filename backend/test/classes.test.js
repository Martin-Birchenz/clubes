const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startServer, createClub, pool } = require("./helpers.js");
const { todayLocal } = require("../src/utils/dates.js");

let server;
let call;
const ctx = {};

before(async () => {
  ({ server, call } = await startServer());
  ctx.club = await createClub(call, "escuelita");
  const t = ctx.club.token;
  const d = await call("POST", "/admin/disciplines", { token: t, body: { name: "Fútbol infantil", slug: "futbol-infantil" } });
  ctx.disc = d.body.data.id;
  const cats = await call("GET", "/admin/members/categories", { token: t });
  await call("POST", "/admin/members", {
    token: t,
    body: { firstName: "Tomás", lastName: "Socio", dni: "50111222", categoryId: cats.body.data[0].id },
  });
});

after(async () => {
  server?.close();
  await pool.end();
});

test("crear un grupo con cupo e inscribir alumnos", async () => {
  const t = ctx.club.token;
  const g = await call("POST", "/admin/classes/groups", {
    token: t,
    body: { disciplineId: ctx.disc, name: "Sub-10", coachName: "Profe Juan", scheduleSummary: "Lun y Mié 18 h", monthlyFee: 8000, capacity: 2, ageRange: "8 a 10 años" },
  });
  assert.equal(g.status, 201, JSON.stringify(g.body));
  ctx.group = g.body.data.id;

  const a = await call("POST", `/admin/classes/groups/${ctx.group}/students`, {
    token: t,
    body: { fullName: "Tomás Socio", dni: "50.111.222", phone: "3435111000", guardianName: "Mamá", medicalNotes: "Asma: lleva inhalador" },
  });
  assert.equal(a.status, 201);
  assert.ok(a.body.data.memberId, "vinculado al socio por DNI");
  ctx.a = a.body.data.id;
  const dup = await call("POST", `/admin/classes/groups/${ctx.group}/students`, {
    token: t,
    body: { fullName: "Tomás Otra Vez", dni: "50111222", phone: "3435111000" },
  });
  assert.equal(dup.status, 409);
  const b = await call("POST", `/admin/classes/groups/${ctx.group}/students`, {
    token: t,
    body: { fullName: "Lola Vecina", phone: "3435222000" },
  });
  ctx.b = b.body.data.id;
  const full = await call("POST", `/admin/classes/groups/${ctx.group}/students`, {
    token: t,
    body: { fullName: "Uno Más", phone: "3435333000" },
  });
  assert.equal(full.status, 409, "cupo completo");
});

test("la cuota de la actividad: sin pagar debe, al pagar queda al día", async () => {
  const t = ctx.club.token;
  let list = await call("GET", `/admin/classes/groups/${ctx.group}/students`, { token: t });
  assert.equal(list.body.data.find((s) => s.id === ctx.a).status, "debtor");
  const groups = await call("GET", "/admin/classes/groups", { token: t });
  assert.equal(Number(groups.body.data[0].debtors), 2);

  const p = await call("POST", `/admin/classes/students/${ctx.a}/payments`, {
    token: t,
    body: { amount: 8000, monthsCovered: 1, paymentMethod: "efectivo" },
  });
  assert.equal(p.status, 201);
  list = await call("GET", `/admin/classes/groups/${ctx.group}/students`, { token: t });
  assert.equal(list.body.data.find((s) => s.id === ctx.a).status, "active");
});

test("asistencia del día: presentes y ausentes, no días futuros", async () => {
  const t = ctx.club.token;
  const date = todayLocal();
  const r = await call("PUT", `/admin/classes/groups/${ctx.group}/attendance`, {
    token: t,
    body: { date, presentIds: [ctx.a, 999999] },
  });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.data, { present: 1, absent: 1 });
  const g = await call("GET", `/admin/classes/groups/${ctx.group}/attendance?date=${date}`, { token: t });
  assert.equal(g.body.data.taken, true);
  assert.equal(g.body.data.students.find((s) => s.id === ctx.a).present, true);
  assert.equal(g.body.data.students.find((s) => s.id === ctx.b).present, false);

  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 2);
  const future = await call("PUT", `/admin/classes/groups/${ctx.group}/attendance`, {
    token: t,
    body: { date: d.toISOString().slice(0, 10), presentIds: [] },
  });
  assert.equal(future.status, 400);
  const list = await call("GET", `/admin/classes/groups/${ctx.group}/students`, { token: t });
  assert.equal(list.body.data.find((s) => s.id === ctx.a).attendance_pct, 100);
});

test("el profe toma asistencia pero no arma grupos ni cobra", async () => {
  const roles = await call("GET", "/admin/roles", { token: ctx.club.token });
  const profe = roles.body.data.find((r) => r.code === "profesor");
  assert.ok(profe, "existe el rol Profesor");
  const email = `profe-${Date.now()}@test.local`;
  await call("POST", "/admin/users", {
    token: ctx.club.token,
    body: { fullName: "Profe Juan", email, roleId: profe.id, password: "profe2026x" },
  });
  const l = await call("POST", "/auth/login", { body: { email, password: "profe2026x" } });
  const pt = l.body.data.token;
  assert.equal((await call("GET", "/admin/classes/groups", { token: pt })).status, 200);
  const att = await call("PUT", `/admin/classes/groups/${ctx.group}/attendance`, {
    token: pt,
    body: { date: todayLocal(), presentIds: [ctx.a, ctx.b] },
  });
  assert.equal(att.status, 200);
  assert.equal((await call("POST", "/admin/classes/groups", { token: pt, body: { disciplineId: ctx.disc, name: "X" } })).status, 403);
  assert.equal(
    (await call("POST", `/admin/classes/students/${ctx.b}/payments`, { token: pt, body: { amount: 1, monthsCovered: 1 } })).status,
    403,
  );
  assert.equal((await call("GET", "/admin/members", { token: pt })).status, 403);
});

test("la web del club muestra los grupos sin datos de los chicos", async () => {
  const r = await call("GET", `/public/c/${ctx.club.slug}/bootstrap`);
  const groups = r.body.data.institutional.classGroups;
  assert.equal(groups.length, 1);
  assert.equal(groups[0].name, "Sub-10");
  assert.equal(groups[0].full, true);
  const text = JSON.stringify(r.body);
  assert.ok(!text.includes("Lola") && !text.includes("inhalador"));
});
