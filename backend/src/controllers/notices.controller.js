const { z } = require("zod");
const pool = require("../config/db.js");
const { hasTable } = require("../utils/schemaCaps.js");
const { todayLocal } = require("../utils/dates.js");

const addDays = (ymd, n) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const sentSchema = z.object({
  memberId: z.coerce.number().int().positive(),
  kind: z.enum(["expiring", "overdue"]),
});

/**
 * Avisos de vencimiento por WhatsApp (los envía secretaría desde su teléfono).
 * expiring = vence en los próximos 7 días; overdue = ya venció (hasta 90 días).
 */
module.exports = {
  async list(req, res, next) {
    try {
      const kind = req.query.kind === "overdue" ? "overdue" : "expiring";
      const today = todayLocal();
      const tracked = await hasTable("member_notices");
      const range = kind === "expiring" ? [today, addDays(today, 7)] : [addDays(today, -90), addDays(today, -1)];
      const [rows] = await pool.query(
        `SELECT m.id, m.member_number, m.first_name, m.last_name, m.phone, m.paid_until,
                mc.name AS category_name, mc.monthly_fee,
                DATEDIFF(?, m.paid_until) AS days_overdue,
                ${tracked ? "n.sent_at" : "NULL"} AS notified_at
         FROM members m
         JOIN member_categories mc ON mc.id = m.category_id
         ${tracked ? "LEFT JOIN member_notices n ON n.member_id = m.id AND n.kind = ? AND n.due_date = m.paid_until" : ""}
         WHERE m.tenant_id = ? AND m.status NOT IN ('suspended','inactive') AND mc.is_exempt = 0
           AND m.paid_until BETWEEN ? AND ?
         ORDER BY m.paid_until ${kind === "expiring" ? "ASC" : "DESC"}, m.last_name
         LIMIT 500`,
        tracked ? [today, kind, req.tenantId, ...range] : [today, req.tenantId, ...range],
      );
      return res.json({ success: true, data: { kind, tracked, members: rows } });
    } catch (e) {
      next(e);
    }
  },

  async markSent(req, res, next) {
    try {
      const { memberId, kind } = sentSchema.parse(req.body || {});
      if (!(await hasTable("member_notices"))) {
        return res.json({ success: true, data: { tracked: false } });
      }
      const [rows] = await pool.query("SELECT paid_until FROM members WHERE id = ? AND tenant_id = ?", [memberId, req.tenantId]);
      if (!rows[0]?.paid_until) {
        return res.status(404).json({ success: false, message: "Socio no encontrado o sin vencimiento" });
      }
      await pool.query(
        `INSERT INTO member_notices (tenant_id, member_id, kind, due_date, sent_by_user_id)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE sent_at = CURRENT_TIMESTAMP, sent_by_user_id = VALUES(sent_by_user_id)`,
        [req.tenantId, memberId, kind, rows[0].paid_until, req.user.userId],
      );
      return res.json({ success: true, data: { tracked: true } });
    } catch (e) {
      next(e);
    }
  },
};
