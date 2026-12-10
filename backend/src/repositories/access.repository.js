const pool = require("../config/db.js");
const { EFFECTIVE_STATUS_SQL } = require("../utils/memberStatus.js");
const { todayLocal } = require("../utils/dates.js");

class AccessRepository {
  async verifyAndLogAccess({ tenantId, code, checkpoint }) {
    const cleanCode = String(code || "").trim().slice(0, 64);
    const today = todayLocal();
    // "30.123.456" tipeado en portería -> "30123456"; un UUID de QR no se toca
    const dniCandidate = /^[\d.\s-]+$/.test(cleanCode)
      ? cleanCode.replace(/\D/g, "")
      : cleanCode;

    // Permite escanear por qr_token (UUID) o ingresar manualmente el DNI
    const [rows] = await pool.query(
      `SELECT 
         m.id, m.member_number, m.dni, m.first_name, m.last_name,
         m.photo_url, m.paid_until,
         ${EFFECTIVE_STATUS_SQL} AS status,
         mc.name AS category_name, mc.is_exempt
       FROM members m
       JOIN member_categories mc ON m.category_id = mc.id
       WHERE m.tenant_id = ? AND (m.qr_token = ? OR m.dni = ?)
       LIMIT 1`,
      [today, tenantId, cleanCode, dniCandidate],
    );

    if (rows.length === 0) {
      return {
        found: false,
        granted: false,
        reason: "Código QR o DNI no registrado en el padrón del club",
      };
    }

    const member = rows[0];
    const paidUntilStr = member.paid_until || null; // YYYY-MM-DD (dateStrings)

    // El estado efectivo ya contempla exención, vencimiento y suspensión
    const granted = member.status === "active";

    const reasons = {
      active: member.is_exempt
        ? "Acceso habilitado — Categoría exenta"
        : "Acceso habilitado — Cuota al día",
      debtor: "Cuota vencida o con deuda pendiente",
      suspended: "Socio suspendido por administración",
      inactive: "Socio dado de baja",
    };
    const reason = reasons[member.status] || "Acceso denegado";

    // Registrar auditoría de ingreso
    await pool.query(
      "INSERT INTO access_logs (tenant_id, member_id, checkpoint, access_granted) VALUES (?, ?, ?, ?)",
      [tenantId, member.id, checkpoint, granted ? 1 : 0],
    );

    return {
      found: true,
      granted,
      reason,
      member: {
        id: member.id,
        memberNumber: member.member_number,
        dni: member.dni,
        fullName: `${member.last_name}, ${member.first_name}`,
        photoUrl: member.photo_url,
        categoryName: member.category_name,
        paidUntil: paidUntilStr,
        status: member.status,
      },
    };
  }

  async getRecentLogs(tenantId) {
    const [rows] = await pool.query(
      `SELECT 
         al.id, al.checkpoint, al.access_granted, al.scanned_at,
         m.member_number, m.dni, m.first_name, m.last_name
       FROM access_logs al
       JOIN members m ON al.member_id = m.id
       WHERE al.tenant_id = ?
       ORDER BY al.scanned_at DESC
       LIMIT 30`,
      [tenantId],
    );
    return rows;
  }
}

module.exports = new AccessRepository();
