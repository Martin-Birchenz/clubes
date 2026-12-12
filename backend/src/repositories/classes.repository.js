const pool = require("../config/db.js");
const { hasColumn } = require("../utils/schemaCaps.js");
const { httpError } = require("../utils/httpError.js");
const { todayLocal } = require("../utils/dates.js");

// Estado efectivo del alumno: con cuota de actividad > 0 y vencimiento pasado, debe.
// Requiere la migración 006 (columna paid_until).
const studentStatusSql = (withPaid) =>
  withPaid
    ? `CASE WHEN s.status = 'inactive' THEN 'inactive'
            WHEN g.monthly_fee > 0 AND (s.paid_until IS NULL OR s.paid_until < ?) THEN 'debtor'
            ELSE 'active' END`
    : "s.status";

class ClassesRepository {
  async features() {
    return {
      attendance: await hasColumn("sport_students", "paid_until"),
    };
  }

  async assertFeature() {
    if (!(await hasColumn("sport_students", "paid_until"))) {
      throw httpError(409, "Falta aplicar la actualización de base de datos 006 (escuelitas)");
    }
  }

  async listGroups(tenantId) {
    const withPaid = await hasColumn("sport_students", "paid_until");
    const extra = withPaid ? ", g.capacity, g.age_range, g.is_public" : ", NULL AS capacity, NULL AS age_range, 1 AS is_public";
    const debtors = withPaid
      ? `(SELECT COUNT(*) FROM sport_students s WHERE s.group_id = g.id AND s.status <> 'inactive'
           AND g.monthly_fee > 0 AND (s.paid_until IS NULL OR s.paid_until < ?))`
      : "0";
    const params = withPaid ? [todayLocal(), tenantId] : [tenantId];
    const [rows] = await pool.query(
      `SELECT g.id, g.name, g.coach_name, g.schedule_summary, g.monthly_fee, g.is_active,
              g.discipline_id, d.name AS discipline_name ${extra},
              (SELECT COUNT(*) FROM sport_students s WHERE s.group_id = g.id AND s.status <> 'inactive') AS students,
              ${debtors} AS debtors
       FROM sport_groups g JOIN disciplines d ON d.id = g.discipline_id
       WHERE g.tenant_id = ?
       ORDER BY g.is_active DESC, d.name, g.name`,
      params,
    );
    return rows.map((r) => ({ ...r, is_active: Boolean(r.is_active), is_public: Boolean(r.is_public) }));
  }

  async assertDiscipline(tenantId, disciplineId) {
    const [rows] = await pool.query("SELECT id FROM disciplines WHERE id = ? AND tenant_id = ?", [disciplineId, tenantId]);
    if (!rows[0]) throw httpError(400, "Disciplina inexistente en este club");
  }

  async getGroup(tenantId, groupId) {
    const groups = await this.listGroups(tenantId);
    const g = groups.find((x) => x.id === groupId);
    if (!g) throw httpError(404, "Grupo no encontrado en este club");
    return g;
  }

  async createGroup(tenantId, data) {
    await this.assertDiscipline(tenantId, data.disciplineId);
    const withExtra = await hasColumn("sport_groups", "capacity");
    const cols = ["tenant_id", "discipline_id", "name", "coach_name", "schedule_summary", "monthly_fee"];
    const vals = [tenantId, data.disciplineId, data.name, data.coachName ?? null, data.scheduleSummary ?? null, data.monthlyFee];
    if (withExtra) {
      cols.push("capacity", "age_range", "is_public");
      vals.push(data.capacity ?? null, data.ageRange ?? null, data.isPublic === false ? 0 : 1);
    }
    const [res] = await pool.query(
      `INSERT INTO sport_groups (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`,
      vals,
    );
    return this.getGroup(tenantId, res.insertId);
  }

  async updateGroup(tenantId, groupId, data) {
    if (data.disciplineId) await this.assertDiscipline(tenantId, data.disciplineId);
    const withExtra = await hasColumn("sport_groups", "capacity");
    const map = {
      disciplineId: "discipline_id",
      name: "name",
      coachName: "coach_name",
      scheduleSummary: "schedule_summary",
      monthlyFee: "monthly_fee",
      isActive: "is_active",
      ...(withExtra ? { capacity: "capacity", ageRange: "age_range", isPublic: "is_public" } : {}),
    };
    const sets = [];
    const params = [];
    for (const [k, col] of Object.entries(map)) {
      if (data[k] !== undefined) {
        sets.push(`${col} = ?`);
        params.push(typeof data[k] === "boolean" ? (data[k] ? 1 : 0) : data[k]);
      }
    }
    if (!sets.length) throw httpError(400, "No hay cambios para guardar");
    const [res] = await pool.query(`UPDATE sport_groups SET ${sets.join(", ")} WHERE id = ? AND tenant_id = ?`, [
      ...params,
      groupId,
      tenantId,
    ]);
    if (res.affectedRows === 0) throw httpError(404, "Grupo no encontrado en este club");
    return this.getGroup(tenantId, groupId);
  }

  async listStudents(tenantId, groupId) {
    await this.getGroup(tenantId, groupId);
    const withPaid = await hasColumn("sport_students", "paid_until");
    const extra = withPaid ? ", s.birth_date, s.paid_until" : ", NULL AS birth_date, NULL AS paid_until";
    const today = todayLocal();
    const [rows] = await pool.query(
      `SELECT s.id, s.full_name, s.dni, s.guardian_name, s.phone, s.medical_notes, s.member_id,
              s.created_at ${extra}, ${studentStatusSql(withPaid)} AS status,
              ${withPaid ? `(SELECT ROUND(100 * AVG(a.present)) FROM sport_attendance a
                 WHERE a.student_id = s.id AND a.class_date >= DATE_SUB(?, INTERVAL 30 DAY))` : "NULL"} AS attendance_pct
       FROM sport_students s JOIN sport_groups g ON g.id = s.group_id
       WHERE s.tenant_id = ? AND s.group_id = ?
       ORDER BY s.status = 'inactive', s.full_name`,
      withPaid ? [today, today, tenantId, groupId] : [tenantId, groupId],
    );
    return rows.map((r) => ({ ...r, attendance_pct: r.attendance_pct === null ? null : Number(r.attendance_pct) }));
  }

  async addStudent(tenantId, groupId, data) {
    const group = await this.getGroup(tenantId, groupId);
    if (!group.is_active) throw httpError(409, "El grupo está cerrado");
    if (group.capacity && Number(group.students) >= group.capacity) {
      throw httpError(409, `El grupo está completo (cupo de ${group.capacity})`);
    }
    // Si el DNI es de un socio del club, se vincula
    let memberId = null;
    if (data.dni) {
      const [m] = await pool.query("SELECT id FROM members WHERE tenant_id = ? AND dni = ? LIMIT 1", [tenantId, data.dni]);
      memberId = m[0]?.id || null;
      const [dup] = await pool.query(
        "SELECT id FROM sport_students WHERE tenant_id = ? AND group_id = ? AND dni = ? AND status <> 'inactive'",
        [tenantId, groupId, data.dni],
      );
      if (dup.length) throw httpError(409, "Ese DNI ya está inscripto en este grupo");
    }
    const withPaid = await hasColumn("sport_students", "paid_until");
    const cols = ["tenant_id", "group_id", "member_id", "full_name", "dni", "guardian_name", "phone", "medical_notes"];
    const vals = [tenantId, groupId, memberId, data.fullName, data.dni ?? null, data.guardianName ?? null, data.phone, data.medicalNotes ?? null];
    if (withPaid) {
      cols.push("birth_date");
      vals.push(data.birthDate ?? null);
    }
    const [res] = await pool.query(
      `INSERT INTO sport_students (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`,
      vals,
    );
    return { id: res.insertId, memberId };
  }

  async updateStudent(tenantId, studentId, data) {
    if (data.groupId) {
      const g = await this.getGroup(tenantId, data.groupId);
      if (g.capacity && Number(g.students) >= g.capacity) {
        throw httpError(409, `El grupo de destino está completo (cupo de ${g.capacity})`);
      }
    }
    const withPaid = await hasColumn("sport_students", "paid_until");
    const map = {
      fullName: "full_name",
      dni: "dni",
      guardianName: "guardian_name",
      phone: "phone",
      medicalNotes: "medical_notes",
      groupId: "group_id",
      status: "status",
      ...(withPaid ? { birthDate: "birth_date", paidUntil: "paid_until" } : {}),
    };
    const sets = [];
    const params = [];
    for (const [k, col] of Object.entries(map)) {
      if (data[k] !== undefined) {
        sets.push(`${col} = ?`);
        params.push(data[k]);
      }
    }
    if (!sets.length) throw httpError(400, "No hay cambios para guardar");
    const [res] = await pool.query(`UPDATE sport_students SET ${sets.join(", ")} WHERE id = ? AND tenant_id = ?`, [
      ...params,
      studentId,
      tenantId,
    ]);
    if (res.affectedRows === 0) throw httpError(404, "Alumno no encontrado en este club");
  }

  async getAttendance(tenantId, groupId, date) {
    await this.assertFeature();
    await this.getGroup(tenantId, groupId);
    const [rows] = await pool.query(
      `SELECT s.id, s.full_name, s.medical_notes, a.present
       FROM sport_students s
       LEFT JOIN sport_attendance a ON a.student_id = s.id AND a.class_date = ?
       WHERE s.tenant_id = ? AND s.group_id = ? AND s.status <> 'inactive'
       ORDER BY s.full_name`,
      [date, tenantId, groupId],
    );
    return {
      date,
      taken: rows.some((r) => r.present !== null),
      students: rows.map((r) => ({ id: r.id, full_name: r.full_name, medical_notes: r.medical_notes, present: r.present === null ? null : Boolean(r.present) })),
    };
  }

  /** Guarda la asistencia del día: presentes los indicados, ausentes el resto. */
  async saveAttendance(tenantId, groupId, userId, date, presentIds) {
    await this.assertFeature();
    if (date > todayLocal()) throw httpError(400, "No se puede tomar asistencia de un día futuro");
    const { students } = await this.getAttendance(tenantId, groupId, date);
    const ids = new Set(students.map((s) => s.id));
    const present = new Set(presentIds.filter((id) => ids.has(id)));
    if (!students.length) return { present: 0, absent: 0 };
    await pool.query(
      `INSERT INTO sport_attendance (tenant_id, group_id, student_id, class_date, present, recorded_by_user_id)
       VALUES ? ON DUPLICATE KEY UPDATE present = VALUES(present), group_id = VALUES(group_id),
         recorded_by_user_id = VALUES(recorded_by_user_id)`,
      [students.map((s) => [tenantId, groupId, s.id, date, present.has(s.id) ? 1 : 0, userId])],
    );
    return { present: present.size, absent: students.length - present.size };
  }

  async recordPayment(tenantId, studentId, userId, { amount, monthsCovered, paymentMethod }) {
    await this.assertFeature();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query(
        "SELECT id, paid_until, status FROM sport_students WHERE id = ? AND tenant_id = ? FOR UPDATE",
        [studentId, tenantId],
      );
      if (!rows[0]) throw httpError(404, "Alumno no encontrado en este club");
      if (rows[0].status === "inactive") throw httpError(409, "El alumno está dado de baja");
      const today = todayLocal();
      const [[d]] = await conn.query(
        "SELECT DATE_FORMAT(DATE_ADD(GREATEST(COALESCE(?, ?), ?), INTERVAL ? MONTH), '%Y-%m-%d') AS next",
        [rows[0].paid_until, today, today, monthsCovered],
      );
      await conn.query(
        `INSERT INTO sport_student_payments (tenant_id, student_id, recorded_by_user_id, amount, months_covered, new_paid_until, payment_method)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [tenantId, studentId, userId, amount, monthsCovered, d.next, paymentMethod],
      );
      await conn.query("UPDATE sport_students SET paid_until = ?, status = 'active' WHERE id = ?", [d.next, studentId]);
      await conn.commit();
      return { newPaidUntil: d.next };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  /** Grupos publicados para la web del club (sin datos de alumnos). */
  async publicGroups(tenantId) {
    const withExtra = await hasColumn("sport_groups", "capacity");
    const [rows] = await pool.query(
      `SELECT g.id, g.name, g.coach_name, g.schedule_summary, g.monthly_fee, d.name AS discipline_name,
              d.id AS discipline_id ${withExtra ? ", g.age_range, g.capacity" : ", NULL AS age_range, NULL AS capacity"},
              (SELECT COUNT(*) FROM sport_students s WHERE s.group_id = g.id AND s.status <> 'inactive') AS students
       FROM sport_groups g JOIN disciplines d ON d.id = g.discipline_id
       WHERE g.tenant_id = ? AND g.is_active = 1 AND d.is_active = 1 ${withExtra ? "AND g.is_public = 1" : ""}
       ORDER BY d.name, g.name`,
      [tenantId],
    );
    return rows.map(({ students, capacity, ...g }) => ({
      ...g,
      monthly_fee: Number(g.monthly_fee),
      full: capacity ? Number(students) >= capacity : false,
    }));
  }
}

module.exports = new ClassesRepository();
