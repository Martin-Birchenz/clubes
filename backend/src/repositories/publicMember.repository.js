const pool = require("../config/db.js");
const { EFFECTIVE_STATUS_SQL } = require("../utils/memberStatus.js");
const { todayLocal } = require("../utils/dates.js");

class PublicMemberRepository {
  async findByTenantAndDni(tenantId, dni) {
    return this.findOne(tenantId, "m.dni = ?", dni);
  }

  async findById(tenantId, memberId) {
    return this.findOne(tenantId, "m.id = ?", memberId);
  }

  async findOne(tenantId, where, value) {
    const [rows] = await pool.query(
      `SELECT 
         m.id, m.member_number, m.dni, m.first_name, m.last_name,
         m.photo_url, m.qr_token, m.paid_until,
         ${EFFECTIVE_STATUS_SQL} AS status,
         mc.name AS category_name, mc.monthly_fee, mc.is_exempt,
         tc.bank_alias, tc.bank_cbu, tc.bank_holder_name,
         tc.whatsapp_secretary
       FROM members m
       JOIN member_categories mc ON m.category_id = mc.id
       JOIN tenant_config tc ON tc.tenant_id = m.tenant_id
       WHERE m.tenant_id = ? AND ${where}
       LIMIT 1`,
      [todayLocal(), tenantId, value],
    );
    return rows[0] || null;
  }
}

module.exports = new PublicMemberRepository();
