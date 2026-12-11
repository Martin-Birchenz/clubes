const crypto = require("crypto");
const pool = require("../config/db.js");
const { EFFECTIVE_STATUS_SQL } = require("../utils/memberStatus.js");
const { todayLocal } = require("../utils/dates.js");
const { httpError } = require("../utils/httpError.js");

const MEMBER_COLUMNS = `
  m.id, m.member_number, m.dni, m.cuit, m.first_name, m.last_name,
  m.email, m.phone, m.photo_url, m.status AS stored_status, m.paid_until, m.qr_token,
  m.created_at,
  mc.id AS category_id, mc.name AS category_name, mc.monthly_fee, mc.is_exempt`;

class MemberRepository {
  async findAllByTenant(tenantId, search = "", status = "") {
    const today = todayLocal();
    let sql = `
      SELECT * FROM (
        SELECT ${MEMBER_COLUMNS}, ${EFFECTIVE_STATUS_SQL} AS status
        FROM members m
        JOIN member_categories mc ON m.category_id = mc.id
        WHERE m.tenant_id = ?
    `;
    const params = [today, tenantId];

    if (search) {
      sql += ` AND (m.dni LIKE ? OR m.first_name LIKE ? OR m.last_name LIKE ? OR m.member_number LIKE ?
               OR CONCAT(m.first_name, ' ', m.last_name) LIKE ? OR CONCAT(m.last_name, ' ', m.first_name) LIKE ?)`;
      const term = `%${search}%`;
      params.push(term, term, term, term, term, term);
    }

    sql += ") AS x";

    if (status) {
      sql += " WHERE x.status = ?";
      params.push(status);
    }

    sql += " ORDER BY x.last_name ASC, x.first_name ASC LIMIT 500";

    const [rows] = await pool.query(sql, params);
    return rows;
  }

  async findById(tenantId, memberId) {
    const [rows] = await pool.query(
      `SELECT ${MEMBER_COLUMNS}, ${EFFECTIVE_STATUS_SQL} AS status
       FROM members m
       JOIN member_categories mc ON m.category_id = mc.id
       WHERE m.tenant_id = ? AND m.id = ?
       LIMIT 1`,
      [todayLocal(), tenantId, memberId],
    );
    return rows[0] || null;
  }

  async getPayments(tenantId, memberId, limit = 50) {
    const [rows] = await pool.query(
      `SELECT p.id, p.amount, p.months_covered, p.new_paid_until, p.payment_method,
              p.external_reference, p.created_at, u.full_name AS recorded_by
       FROM member_payments p
       LEFT JOIN users u ON u.id = p.recorded_by_user_id
       WHERE p.tenant_id = ? AND p.member_id = ?
       ORDER BY p.created_at DESC, p.id DESC
       LIMIT ?`,
      [tenantId, memberId, limit],
    );
    return rows;
  }

  async getCategoriesByTenant(tenantId) {
    const [rows] = await pool.query(
      "SELECT id, name, monthly_fee, is_exempt FROM member_categories WHERE tenant_id = ? AND is_active = 1 ORDER BY name ASC",
      [tenantId],
    );
    return rows;
  }

  async assertCategory(conn, tenantId, categoryId) {
    const [rows] = await conn.query(
      "SELECT id FROM member_categories WHERE id = ? AND tenant_id = ? AND is_active = 1 LIMIT 1",
      [categoryId, tenantId],
    );
    if (rows.length === 0) throw httpError(400, "Categoría inexistente en este club");
  }

  async create(tenantId, data) {
    await this.assertCategory(pool, tenantId, data.categoryId);
    const memberNumber = data.memberNumber || `SOC-${data.dni}`;
    const [res] = await pool.query(
      `INSERT INTO members
        (tenant_id, category_id, member_number, dni, cuit, first_name, last_name,
         email, phone, qr_token, status, paid_until)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tenantId,
        data.categoryId,
        memberNumber,
        data.dni,
        data.cuit ?? null,
        data.firstName,
        data.lastName,
        data.email ?? null,
        data.phone ?? null,
        crypto.randomUUID(),
        data.status || "active",
        data.paidUntil ?? null,
      ],
    );
    return this.findById(tenantId, res.insertId);
  }

  async update(tenantId, memberId, data) {
    const map = {
      categoryId: "category_id",
      memberNumber: "member_number",
      dni: "dni",
      cuit: "cuit",
      firstName: "first_name",
      lastName: "last_name",
      email: "email",
      phone: "phone",
      status: "status",
      paidUntil: "paid_until",
    };
    if (data.categoryId) await this.assertCategory(pool, tenantId, data.categoryId);
    if (data.memberNumber === null) delete data.memberNumber; // obligatorio en la base

    const sets = [];
    const params = [];
    for (const [key, column] of Object.entries(map)) {
      if (data[key] !== undefined) {
        sets.push(`${column} = ?`);
        params.push(data[key]);
      }
    }
    if (sets.length === 0) throw httpError(400, "No hay cambios para guardar");

    params.push(memberId, tenantId);
    const [res] = await pool.query(
      `UPDATE members SET ${sets.join(", ")} WHERE id = ? AND tenant_id = ?`,
      params,
    );
    if (res.affectedRows === 0) throw httpError(404, "Socio no encontrado en este club");
    return this.findById(tenantId, memberId);
  }

  /** Genera un QR nuevo (invalida el anterior, ej. si se filtró o perdió). */
  async regenerateQr(tenantId, memberId) {
    const qr = crypto.randomUUID();
    const [res] = await pool.query(
      "UPDATE members SET qr_token = ? WHERE id = ? AND tenant_id = ?",
      [qr, memberId, tenantId],
    );
    if (res.affectedRows === 0) throw httpError(404, "Socio no encontrado en este club");
    return qr;
  }

  async registerPaymentAcid(data) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const result = await this.applyPayment(conn, data);
      await conn.commit();
      return result;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  /**
   * Registra un cobro de cuota dentro de una transacción abierta por quien
   * llama (cobro en ventanilla o pago aprobado de Mercado Pago).
   */
  async applyPayment(
    conn,
    { tenantId, memberId, userId, amount, monthsCovered, paymentMethod, externalReference = null, allowInactive = false },
  ) {
    // Bloqueo de fila del socio para evitar cobros duplicados concurrentes
    const [members] = await conn.query(
      "SELECT id, paid_until, status FROM members WHERE id = ? AND tenant_id = ? FOR UPDATE",
      [memberId, tenantId],
    );

    if (members.length === 0) throw httpError(404, "Socio no encontrado en este club");
    if (members[0].status === "inactive" && !allowInactive) {
      throw httpError(409, "El socio está dado de baja: reactivalo antes de cobrar");
    }

    // Nueva fecha: si ya tenía vencimiento futuro suma meses sobre ese; si no, desde hoy
    // ("hoy" en hora argentina, no en UTC del servidor de base de datos)
    const today = todayLocal();
    const [dateRows] = await conn.query(
      `SELECT DATE_FORMAT(DATE_ADD(GREATEST(COALESCE(?, ?), ?), INTERVAL ? MONTH), '%Y-%m-%d') AS next_paid_until`,
      [members[0].paid_until, today, today, monthsCovered],
    );
    const newPaidUntil = dateRows[0].next_paid_until;

    const [ins] = await conn.query(
      `INSERT INTO member_payments
        (tenant_id, member_id, recorded_by_user_id, amount, months_covered, new_paid_until, payment_method, external_reference)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [tenantId, memberId, userId || null, amount, monthsCovered, newPaidUntil, paymentMethod, externalReference],
    );

    // Un socio suspendido sigue suspendido aunque pague (decisión administrativa)
    await conn.query(
      `UPDATE members
       SET status = IF(status = 'suspended', 'suspended', 'active'), paid_until = ?
       WHERE id = ? AND tenant_id = ?`,
      [newPaidUntil, memberId, tenantId],
    );

    return { paymentId: ins.insertId, memberId, newPaidUntil };
  }
}

module.exports = new MemberRepository();
