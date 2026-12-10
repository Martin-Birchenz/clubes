// Las fechas de negocio ("hoy", vencimientos, turnos) se calculan en la zona
// horaria del club. Node y MySQL (Aiven) corren en UTC: entre las 21:00 y las
// 24:00 de Argentina, CURDATE() y toISOString() ya devuelven "mañana".
const DEFAULT_TZ = process.env.APP_TIMEZONE || "America/Argentina/Buenos_Aires";

/** Fecha local YYYY-MM-DD en la zona horaria del negocio. */
function todayLocal(timeZone = DEFAULT_TZ, now = new Date()) {
  // en-CA formatea como YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Normaliza un DATE de mysql2 (Date o string) a YYYY-MM-DD sin correr el día. */
function toDateOnly(value) {
  if (!value) return null;
  if (typeof value === "string") return value.slice(0, 10);
  if (value instanceof Date) {
    // mysql2 construye DATE como medianoche local del proceso
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(value).slice(0, 10);
}

module.exports = { todayLocal, toDateOnly, DEFAULT_TZ };
