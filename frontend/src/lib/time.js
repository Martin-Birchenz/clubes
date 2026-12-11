// Utilidades de horario de turnos. Las horas pueden pasar de 24 (cierre
// después de medianoche): "25:00" es la 01:00 del día siguiente.
export const toMin = (t) => {
  const [h, m] = String(t || "0:0").split(":").map(Number);
  return h * 60 + (m || 0);
};

export const toHHMM = (min) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

export const displayTime = (t) => toHHMM(toMin(t) % 1440);

export const WEEKDAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
export const WEEKDAYS_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

/** Hoy en Argentina, YYYY-MM-DD */
export const todayAR = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

export const addDays = (ymd, n) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const weekdayOf = (ymd) => new Date(`${ymd}T12:00:00Z`).getUTCDay();

export const longDate = (ymd) =>
  new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${ymd}T12:00:00Z`));

/** Opciones de hora cada 30 min, de 06:00 a 02:00 del día siguiente. */
export const TIME_OPTIONS = Array.from({ length: 41 }, (_, i) => {
  const min = 6 * 60 + i * 30;
  const value = toHHMM(min);
  return { value, label: min >= 1440 ? `${displayTime(value)} (madrugada)` : value };
});

export const durationLabel = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m}` : `${h} h`;
};
