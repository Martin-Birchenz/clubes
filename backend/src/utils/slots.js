// Motor de disponibilidad: arma los turnos de un día a partir de los horarios
// de apertura del espacio, la duración y las reservas existentes.
// Todo en minutos desde las 00:00 del día del turno; admite cierres
// después de medianoche (ej. 25:00 = 01:00 del día siguiente).

const toMin = (t) => {
  const [h, m] = String(t).split(":").map(Number);
  return h * 60 + (m || 0);
};

const toHHMM = (min) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

/** Hora para mostrar: 25:00 -> 01:00 */
const displayTime = (t) => {
  const min = toMin(t) % (24 * 60);
  return toHHMM(min);
};

/**
 * @param {object} p
 * @param {{open_time:string, close_time:string}[]} p.hours  franjas del día
 * @param {number} p.slotMinutes   duración del turno
 * @param {number} p.stepMinutes   cada cuánto empieza un turno
 * @param {number} p.capacity      1 = exclusivo; >1 = cupo
 * @param {{start_time:string,end_time:string,party_size?:number}[]} p.reservations
 * @param {number|null} p.nowMinutes  si es hoy, minutos actuales (los turnos pasados no se ofrecen)
 */
function buildSlots({ hours, slotMinutes, stepMinutes, capacity = 1, reservations, nowMinutes = null }) {
  const slot = Math.max(5, Number(slotMinutes) || 60);
  const step = Math.max(5, Number(stepMinutes) || slot);
  const cap = Math.max(1, Number(capacity) || 1);
  const busy = reservations.map((r) => ({
    s: toMin(r.start_time),
    e: toMin(r.end_time),
    n: Number(r.party_size) || 1,
  }));

  const out = [];
  const ranges = [...hours]
    .map((h) => ({ o: toMin(h.open_time), c: toMin(h.close_time) }))
    .filter((r) => r.c > r.o)
    .sort((a, b) => a.o - b.o);

  for (const { o, c } of ranges) {
    for (let s = o; s + slot <= c; s += step) {
      const e = s + slot;
      const used = busy.filter((b) => s < b.e && e > b.s).reduce((acc, b) => acc + b.n, 0);
      const remaining = Math.max(0, cap - used);
      const past = nowMinutes !== null && s < nowMinutes;
      out.push({
        start: toHHMM(s),
        end: toHHMM(e),
        label: `${displayTime(toHHMM(s))} a ${displayTime(toHHMM(e))}`,
        remaining,
        available: remaining > 0 && !past,
        past,
      });
    }
  }
  return out;
}

module.exports = { buildSlots, toMin, toHHMM, displayTime };
