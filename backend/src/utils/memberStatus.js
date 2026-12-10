// Estado efectivo del socio: la morosidad se deriva del vencimiento (paid_until)
// en cada lectura, así no depende de un proceso batch ni de cambios manuales.
//   - suspended / inactive: decisión administrativa, siempre manda
//   - categoría exenta (ej. Vitalicio): al día
//   - paid_until vencido: moroso
//   - resto: el estado guardado
// Requiere los alias `m` (members) y `mc` (member_categories) y un parámetro
// `?` con la fecha de hoy (YYYY-MM-DD).
const EFFECTIVE_STATUS_SQL = `
  CASE
    WHEN m.status IN ('suspended','inactive') THEN m.status
    WHEN mc.is_exempt = 1 THEN 'active'
    WHEN m.paid_until IS NOT NULL AND m.paid_until < ? THEN 'debtor'
    ELSE m.status
  END`;

module.exports = { EFFECTIVE_STATUS_SQL };
