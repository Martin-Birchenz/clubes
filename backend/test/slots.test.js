const { test } = require("node:test");
const assert = require("node:assert/strict");
const { buildSlots } = require("../src/utils/slots.js");

test("turnos de 60 min cada 60, con una reserva tomada", () => {
  const slots = buildSlots({
    hours: [{ open_time: "18:00:00", close_time: "22:00:00" }],
    slotMinutes: 60,
    stepMinutes: 60,
    reservations: [{ start_time: "19:00:00", end_time: "20:00:00" }],
  });
  assert.deepEqual(slots.map((s) => [s.start, s.available]), [
    ["18:00", true],
    ["19:00", false],
    ["20:00", true],
    ["21:00", true],
  ]);
});

test("pádel de 90 min cada 30 y cierre después de medianoche", () => {
  const slots = buildSlots({
    hours: [{ open_time: "22:00:00", close_time: "25:00:00" }],
    slotMinutes: 90,
    stepMinutes: 30,
    reservations: [{ start_time: "22:30:00", end_time: "24:00:00" }],
  });
  assert.deepEqual(slots.map((s) => [s.start, s.available]), [
    ["22:00", false],
    ["22:30", false],
    ["23:00", false],
    ["23:30", false],
  ]);
  assert.equal(slots[3].label, "23:30 a 01:00");
});

test("espacio con cupo: se llena por cantidad de lugares", () => {
  const slots = buildSlots({
    hours: [{ open_time: "08:00:00", close_time: "09:00:00" }],
    slotMinutes: 60,
    stepMinutes: 60,
    capacity: 3,
    reservations: [
      { start_time: "08:00:00", end_time: "09:00:00", party_size: 2 },
    ],
  });
  assert.equal(slots[0].remaining, 1);
  assert.equal(slots[0].available, true);
});

test("hoy no ofrece turnos que ya empezaron", () => {
  const slots = buildSlots({
    hours: [{ open_time: "10:00:00", close_time: "13:00:00" }],
    slotMinutes: 60,
    stepMinutes: 60,
    reservations: [],
    nowMinutes: 11 * 60 + 15,
  });
  assert.deepEqual(slots.map((s) => s.available), [false, false, true]);
});
