const bcrypt = require("bcryptjs");
const pool = require("../config/db.js");
const { httpError } = require("../utils/httpError.js");

// Roles predeterminados de cada club. Los clubes creados antes no tenían
// "porteria": se completa solo la primera vez que se listan los roles.
const DEFAULT_ROLES = [
  ["club_admin", "Administrador General", ["all"]],
  ["secretaria", "Secretaría y Socios", ["members", "bookings", "colonia"]],
  ["tesoreria", "Tesorería y Caja", ["members", "finance", "canteen"]],
  ["cantina", "Operador de Cantina", ["canteen"]],
  ["porteria", "Portería", ["access_control"]],
  ["profesor", "Profesor / Entrenador", ["classes"]],
];

const parse = (p) => {
  if (!p) return {};
  if (typeof p === "string") {
    try {
      return JSON.parse(p);
    } catch {
      return {};
    }
  }
  return p;
};

class UsersRepository {
  async ensureDefaultRoles(tenantId) {
    const [existing] = await pool.query("SELECT code FROM roles WHERE tenant_id = ?", [tenantId]);
    const have = new Set(existing.map((r) => r.code));
    const missing = DEFAULT_ROLES.filter(([code]) => !have.has(code));
    if (missing.length) {
      await pool.query(
        "INSERT IGNORE INTO roles (tenant_id, code, name, permissions, is_system_default) VALUES ?",
        [missing.map(([code, name, modules]) => [tenantId, code, name, JSON.stringify({ modules }), 1])],
      );
    }
  }

  async listRoles(tenantId) {
    await this.ensureDefaultRoles(tenantId);
    const [rows] = await pool.query(
      "SELECT id, code, name, permissions FROM roles WHERE tenant_id = ? ORDER BY FIELD(code,'club_admin','secretaria','tesoreria','cantina','porteria','profesor'), name",
      [tenantId],
    );
    return rows.map((r) => ({ ...r, permissions: parse(r.permissions) }));
  }

  async list(tenantId) {
    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.last_login_at, u.created_at,
              r.id AS role_id, r.code AS role_code, r.name AS role_name
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.tenant_id = ?
       ORDER BY u.is_active DESC, u.full_name`,
      [tenantId],
    );
    return rows.map((u) => ({ ...u, is_active: Boolean(u.is_active) }));
  }

  async assertRole(conn, tenantId, roleId) {
    const [rows] = await conn.query("SELECT id, code FROM roles WHERE id = ? AND tenant_id = ?", [roleId, tenantId]);
    if (!rows[0]) throw httpError(400, "Rol inexistente en este club");
    return rows[0];
  }

  async create(tenantId, data) {
    await this.assertRole(pool, tenantId, data.roleId);
    const hash = await bcrypt.hash(data.password, 10);
    try {
      const [res] = await pool.query(
        `INSERT INTO users (tenant_id, role_id, full_name, email, password_hash, phone)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [tenantId, data.roleId, data.fullName, data.email, hash, data.phone || null],
      );
      return this.findById(tenantId, res.insertId);
    } catch (err) {
      if (err.code === "ER_DUP_ENTRY") throw httpError(409, "Ya existe un usuario con ese email");
      throw err;
    }
  }

  async findById(tenantId, userId) {
    const all = await this.list(tenantId);
    return all.find((u) => u.id === userId) || null;
  }

  /** Cantidad de administradores activos, sin contar a `exceptId`. */
  async activeAdmins(conn, tenantId, exceptId) {
    const [[row]] = await conn.query(
      `SELECT COUNT(*) AS n FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.tenant_id = ? AND u.is_active = 1 AND r.code = 'club_admin' AND u.id <> ?`,
      [tenantId, exceptId],
    );
    return Number(row.n);
  }

  async update(tenantId, userId, actorId, data) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query(
        `SELECT u.id, r.code AS role_code FROM users u JOIN roles r ON r.id = u.role_id
         WHERE u.id = ? AND u.tenant_id = ? FOR UPDATE`,
        [userId, tenantId],
      );
      const current = rows[0];
      if (!current) throw httpError(404, "Usuario no encontrado en este club");

      let newRoleCode = current.role_code;
      if (data.roleId) newRoleCode = (await this.assertRole(conn, tenantId, data.roleId)).code;

      if (userId === actorId && (data.isActive === false || newRoleCode !== current.role_code)) {
        throw httpError(409, "No podés desactivarte ni cambiarte el rol a vos mismo");
      }
      const losesAdmin =
        current.role_code === "club_admin" && (newRoleCode !== "club_admin" || data.isActive === false);
      if (losesAdmin && (await this.activeAdmins(conn, tenantId, userId)) === 0) {
        throw httpError(409, "El club tiene que tener al menos un Administrador General activo");
      }

      const sets = [];
      const params = [];
      if (data.fullName !== undefined) { sets.push("full_name = ?"); params.push(data.fullName); }
      if (data.phone !== undefined) { sets.push("phone = ?"); params.push(data.phone || null); }
      if (data.roleId !== undefined) { sets.push("role_id = ?"); params.push(data.roleId); }
      if (data.isActive !== undefined) { sets.push("is_active = ?"); params.push(data.isActive ? 1 : 0); }
      await conn.query(`UPDATE users SET ${sets.join(", ")} WHERE id = ? AND tenant_id = ?`, [...params, userId, tenantId]);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
    return this.findById(tenantId, userId);
  }

  async resetPassword(tenantId, userId, password) {
    const hash = await bcrypt.hash(password, 10);
    const [res] = await pool.query("UPDATE users SET password_hash = ? WHERE id = ? AND tenant_id = ?", [
      hash,
      userId,
      tenantId,
    ]);
    if (res.affectedRows === 0) throw httpError(404, "Usuario no encontrado en este club");
  }

  async changeOwnPassword(userId, currentPassword, newPassword) {
    const [rows] = await pool.query("SELECT password_hash FROM users WHERE id = ?", [userId]);
    if (!rows[0] || !(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
      throw httpError(400, "La contraseña actual no es correcta");
    }
    await pool.query("UPDATE users SET password_hash = ? WHERE id = ?", [await bcrypt.hash(newPassword, 10), userId]);
  }
}

module.exports = new UsersRepository();
