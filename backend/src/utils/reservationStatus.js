const { hasColumn } = require("./schemaCaps.js");

/**
 * Condición SQL de "reserva que ocupa el espacio": confirmadas, completadas y
 * las apartadas esperando el pago de la seña cuyo plazo todavía no venció.
 * Sin la migración 004 no existen reservas apartadas.
 */
async function occupyingClause(alias = "") {
  const a = alias ? `${alias}.` : "";
  const holds = await hasColumn("reservations", "hold_expires_at");
  return holds
    ? `(${a}status IN ('confirmed','completed') OR (${a}status = 'pending_payment' AND ${a}hold_expires_at > UTC_TIMESTAMP()))`
    : `${a}status IN ('confirmed','completed')`;
}

module.exports = { occupyingClause };
