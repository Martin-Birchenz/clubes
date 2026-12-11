const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startServer, createClub, pool } = require("./helpers.js");
const { todayLocal } = require("../src/utils/dates.js");

let server;
let call;
const ctx = {};

// Próximo viernes (al menos una semana adelante, para no chocar con "hoy")
function nextFriday() {
  const d = new Date(`${todayLocal()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 7);
  while (d.getUTCDay() !== 5) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
const plusDays = (ymd, n) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

before(async () => {
  ({ server, call } = await startServer());
  ctx.club = await createClub(call, "turnos");
  const t = ctx.club.token;
  const padel = await call("POST", "/admin/disciplines", { token: t, body: { name: "Pádel", slug: "padel" } });
  const nat = await call("POST", "/admin/disciplines", { token: t, body: { name: "Natación", slug: "natacion" } });
  const c1 = await call("POST", "/admin/facilities", {
    token: t,
    body: { disciplineId: padel.body.data.id, name: "Cancha 1", defaultPrice: 24000 },
  });
  const pool1 = await call("POST", "/admin/facilities", {
    token: t,
    body: { disciplineId: nat.body.data.id, name: "Pileta libre", defaultPrice: 3000 },
  });
  ctx.cancha = c1.body.data.id;
  ctx.pileta = pool1.body.data.id;
  ctx.friday = nextFriday();
});

after(async () => {
  server?.close();
  await pool.end();
});

test("el turnero nuevo está habilitado (migración 003 aplicada)", async () => {
  const r = await call("GET", "/admin/schedule/status", { token: ctx.club.token });
  assert.equal(r.body.data.enabled, true);
});

test("configurar horarios: pádel de 90 min cada 30, viernes hasta la 01:00", async () => {
  const bad = await call("PUT", `/admin/facilities/${ctx.cancha}/config`, {
    token: ctx.club.token,
    body: {
      slotMinutes: 90,
      stepMinutes: 30,
      hours: [
        { weekday: 5, open: "18:00", close: "22:00" },
        { weekday: 5, open: "21:00", close: "23:00" },
      ],
    },
  });
  assert.equal(bad.status, 400, "franjas superpuestas");

  const r = await call("PUT", `/admin/facilities/${ctx.cancha}/config`, {
    token: ctx.club.token,
    body: {
      slotMinutes: 90,
      stepMinutes: 30,
      depositAmount: 8000,
      hours: [{ weekday: 5, open: "18:00", close: "25:00" }],
    },
  });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.data.hours, [{ weekday: 5, open: "18:00", close: "25:00" }]);

  const av = await call("GET", `/admin/availability?date=${ctx.friday}&facilityId=${ctx.cancha}`, {
    token: ctx.club.token,
  });
  const slots = av.body.data.facilities[0].slots;
  assert.equal(slots.length, 12); // 18:00 … 23:30
  assert.equal(slots.at(-1).label, "23:30 a 01:00");
  assert.ok(slots.every((s) => s.available));
});

test("una reserva ocupa los turnos que se superponen", async () => {
  const r = await call("POST", "/admin/reservations", {
    token: ctx.club.token,
    body: {
      facilityId: ctx.cancha,
      clientName: "Díaz",
      clientPhone: "3435000111",
      reservationDate: ctx.friday,
      startTime: "19:00",
      endTime: "20:30",
    },
  });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const av = await call("GET", `/admin/availability?date=${ctx.friday}&facilityId=${ctx.cancha}`, {
    token: ctx.club.token,
  });
  const byStart = Object.fromEntries(av.body.data.facilities[0].slots.map((s) => [s.start, s.available]));
  assert.equal(byStart["18:00"], false);
  assert.equal(byStart["19:00"], false);
  assert.equal(byStart["20:00"], false);
  assert.equal(byStart["20:30"], true);
  assert.equal(av.body.data.facilities[0].reservations[0].client_name, "Díaz");
});

test("turno fijo semanal: salta fechas ocupadas y se puede dar de baja", async () => {
  // Ocupamos la segunda semana antes de crear el fijo
  await call("POST", "/admin/reservations", {
    token: ctx.club.token,
    body: {
      facilityId: ctx.cancha,
      clientName: "Otro",
      clientPhone: "3435000222",
      reservationDate: plusDays(ctx.friday, 7),
      startTime: "21:00",
      endTime: "22:30",
    },
  });
  const r = await call("POST", "/admin/reservation-series", {
    token: ctx.club.token,
    body: {
      facilityId: ctx.cancha,
      clientName: "Sosa",
      clientPhone: "3435000333",
      startDate: ctx.friday,
      startTime: "21:00",
      endTime: "22:30",
      weeks: 4,
    },
  });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal(r.body.data.created.length, 3);
  assert.deepEqual(r.body.data.skipped, [plusDays(ctx.friday, 7)]);

  const list = await call("GET", "/admin/reservation-series", { token: ctx.club.token });
  const serie = list.body.data.find((s) => s.id === r.body.data.id);
  assert.equal(serie.weekday, 5);
  assert.equal(Number(serie.upcoming), 3);

  const cancel = await call("POST", `/admin/reservation-series/${serie.id}/cancel`, {
    token: ctx.club.token,
    body: { fromDate: plusDays(ctx.friday, 14) },
  });
  assert.equal(cancel.status, 200);
  assert.equal(cancel.body.data.cancelled, 2);
});

test("espacio con cupo: se suman personas y el precio es por persona", async () => {
  const cfg = await call("PUT", `/admin/facilities/${ctx.pileta}/config`, {
    token: ctx.club.token,
    body: {
      slotMinutes: 60,
      stepMinutes: 60,
      capacity: 3,
      hours: [{ weekday: 5, open: "08:00", close: "10:00" }],
    },
  });
  assert.equal(cfg.status, 200);
  const base = {
    facilityId: ctx.pileta,
    clientName: "Nadador",
    clientPhone: "3435000444",
    reservationDate: ctx.friday,
    startTime: "08:00",
    endTime: "09:00",
  };
  const a = await call("POST", "/admin/reservations", { token: ctx.club.token, body: { ...base, partySize: 2 } });
  assert.equal(a.status, 201);
  assert.equal(a.body.data.finalPrice, 6000);
  const full = await call("POST", "/admin/reservations", { token: ctx.club.token, body: { ...base, partySize: 2 } });
  assert.equal(full.status, 409);
  const one = await call("POST", "/admin/reservations", { token: ctx.club.token, body: { ...base, partySize: 1 } });
  assert.equal(one.status, 201);
});

test("web pública: muestra turnos libres sin datos de quién reservó", async () => {
  await call("PUT", `/admin/facilities/${ctx.pileta}/config`, {
    token: ctx.club.token,
    body: { slotMinutes: 60, stepMinutes: 60, capacity: 3, isPublic: false, hours: [{ weekday: 5, open: "08:00", close: "10:00" }] },
  });
  const r = await call("GET", `/public/c/${ctx.club.slug}/bookings/slots?date=${ctx.friday}`);
  assert.equal(r.status, 200);
  assert.equal(r.body.data.enabled, true);
  assert.equal(r.body.data.facilities.length, 1, "la pileta no pública no aparece");
  const text = JSON.stringify(r.body);
  assert.ok(!text.includes("Díaz") && !text.includes("3435000111"));
  assert.equal(r.body.data.facilities[0].depositAmount, 8000);
});
