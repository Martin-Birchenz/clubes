const pool = require("../config/db.js");
const { hasColumn } = require("../utils/schemaCaps.js");
const { buildSlots, toMin } = require("../utils/slots.js");
const { todayLocal, DEFAULT_TZ } = require("../utils/dates.js");
const { httpError } = require("../utils/httpError.js");
const { occupyingClause } = require("../utils/reservationStatus.js");

const weekdayOf = (ymd) => new Date(`${ymd}T12:00:00Z`).getUTCDay();

const addDays = (ymd, days) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

function nowMinutesLocal() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: DEFAULT_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const h = Number(parts.find((p) => p.type === "hour").value);
  const m = Number(parts.find((p) => p.type === "minute").value);
  return h * 60 + m;
}

class ScheduleRepository {
  /** La configuración de horarios requiere la migración 003. */
  async isEnabled() {
    return hasColumn("facilities", "slot_minutes");
  }

  async assertEnabled() {
    if (!(await this.isEnabled())) {
      throw httpError(
        409,
        "Falta aplicar la actualización de base de datos 003 (turnos). Pedile al administrador del sistema que la ejecute.",
      );
    }
  }

  async getFacilityConfig(tenantId, facilityId) {
    await this.assertEnabled();
    const [rows] = await pool.query(
      `SELECT f.id, f.name, f.discipline_id, d.name AS discipline_name, f.default_price,
              f.member_discount_percent, f.slot_minutes, f.slot_step_minutes, f.deposit_amount,
              f.capacity, f.is_public
       FROM facilities f JOIN disciplines d ON d.id = f.discipline_id
       WHERE f.id = ? AND f.tenant_id = ? AND f.is_active = 1`,
      [facilityId, tenantId],
    );
    if (!rows[0]) throw httpError(404, "Espacio no encontrado en este club");
    const [hours] = await pool.query(
      `SELECT weekday, TIME_FORMAT(open_time, '%H:%i') AS open, TIME_FORMAT(close_time, '%H:%i') AS close
       FROM facility_hours WHERE tenant_id = ? AND facility_id = ?
       ORDER BY weekday, open_time`,
      [tenantId, facilityId],
    );
    return { ...rows[0], is_public: Boolean(rows[0].is_public), hours };
  }

  async saveFacilityConfig(tenantId, facilityId, data) {
    await this.assertEnabled();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [fac] = await conn.query(
        "SELECT id FROM facilities WHERE id = ? AND tenant_id = ? AND is_active = 1 FOR UPDATE",
        [facilityId, tenantId],
      );
      if (!fac[0]) throw httpError(404, "Espacio no encontrado en este club");

      const sets = [
        "slot_minutes = ?",
        "slot_step_minutes = ?",
        "deposit_amount = ?",
        "capacity = ?",
        "is_public = ?",
      ];
      const params = [
        data.slotMinutes,
        data.stepMinutes,
        data.depositAmount,
        data.capacity,
        data.isPublic ? 1 : 0,
      ];
      if (data.name !== undefined) {
        sets.push("name = ?");
        params.push(data.name);
      }
      if (data.defaultPrice !== undefined) {
        sets.push("default_price = ?");
        params.push(data.defaultPrice);
      }
      if (data.memberDiscountPercent !== undefined) {
        sets.push("member_discount_percent = ?");
        params.push(data.memberDiscountPercent);
      }
      await conn.query(
        `UPDATE facilities SET ${sets.join(", ")} WHERE id = ? AND tenant_id = ?`,
        [...params, facilityId, tenantId],
      );

      // Franjas superpuestas en el mismo día generarían turnos duplicados
      const byDay = {};
      for (const h of data.hours) (byDay[h.weekday] ||= []).push(h);
      for (const list of Object.values(byDay)) {
        list.sort((a, b) => (a.open < b.open ? -1 : 1));
        for (let i = 1; i < list.length; i++) {
          if (list[i].open < list[i - 1].close) {
            throw httpError(400, "Hay franjas horarias superpuestas en un mismo día");
          }
        }
      }

      await conn.query("DELETE FROM facility_hours WHERE tenant_id = ? AND facility_id = ?", [
        tenantId,
        facilityId,
      ]);
      if (data.hours.length) {
        await conn.query(
          "INSERT INTO facility_hours (tenant_id, facility_id, weekday, open_time, close_time) VALUES ?",
          [data.hours.map((h) => [tenantId, facilityId, h.weekday, h.open, h.close])],
        );
      }
      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
    return this.getFacilityConfig(tenantId, facilityId);
  }

  /**
   * Turnos del día por espacio. Con `publicOnly` sólo espacios publicados y
   * sin datos de quién reservó (privacidad).
   */
  async getDayAvailability(tenantId, date, { facilityId, disciplineId, allowedDisciplineIds, publicOnly } = {}) {
    await this.assertEnabled();
    let sql = `
      SELECT f.id, f.name, f.discipline_id, d.name AS discipline_name, f.default_price,
             f.member_discount_percent, f.slot_minutes, f.slot_step_minutes, f.deposit_amount,
             f.capacity, f.is_public
      FROM facilities f JOIN disciplines d ON d.id = f.discipline_id
      WHERE f.tenant_id = ? AND f.is_active = 1 AND d.is_active = 1`;
    const params = [tenantId];
    if (publicOnly) sql += " AND f.is_public = 1 AND d.has_bookings = 1";
    if (facilityId) {
      sql += " AND f.id = ?";
      params.push(facilityId);
    }
    if (disciplineId) {
      sql += " AND f.discipline_id = ?";
      params.push(disciplineId);
    }
    if (Array.isArray(allowedDisciplineIds) && allowedDisciplineIds.length) {
      sql += " AND f.discipline_id IN (?)";
      params.push(allowedDisciplineIds);
    }
    sql += " ORDER BY d.name, f.name";
    const [facilities] = await pool.query(sql, params);
    if (!facilities.length) return [];

    const ids = facilities.map((f) => f.id);
    const weekday = weekdayOf(date);
    const [hours] = await pool.query(
      `SELECT facility_id, open_time, close_time FROM facility_hours
       WHERE tenant_id = ? AND facility_id IN (?) AND weekday = ?`,
      [tenantId, ids, weekday],
    );
    const occupying = await occupyingClause("r");
    const [reservations] = await pool.query(
      `SELECT r.id, r.facility_id, TIME_FORMAT(r.start_time, '%H:%i') AS start_time,
              TIME_FORMAT(r.end_time, '%H:%i') AS end_time, r.party_size, r.status,
              r.client_name, r.client_phone, r.payment_status, r.final_price, r.deposit_paid,
              r.reservation_type, r.series_id, r.notes
       FROM reservations r
       WHERE r.tenant_id = ? AND r.facility_id IN (?) AND r.reservation_date = ? AND ${occupying}
       ORDER BY r.start_time`,
      [tenantId, ids, date],
    );

    const today = todayLocal();
    const nowMinutes = date === today ? nowMinutesLocal() : date < today ? 24 * 60 * 2 : null;

    return facilities.map((f) => {
      const own = reservations.filter((r) => r.facility_id === f.id);
      const slots = buildSlots({
        hours: hours.filter((h) => h.facility_id === f.id),
        slotMinutes: f.slot_minutes,
        stepMinutes: f.slot_step_minutes,
        capacity: f.capacity,
        reservations: own,
        nowMinutes,
      });
      const base = {
        id: f.id,
        name: f.name,
        disciplineId: f.discipline_id,
        disciplineName: f.discipline_name,
        price: Number(f.default_price),
        memberDiscountPercent: f.member_discount_percent,
        slotMinutes: f.slot_minutes,
        depositAmount: Number(f.deposit_amount),
        capacity: f.capacity,
        isPublic: Boolean(f.is_public),
        hasHours: hours.some((h) => h.facility_id === f.id),
      };
      if (publicOnly) {
        return {
          ...base,
          slots: slots.map(({ start, end, label, available, remaining }) => ({
            start,
            end,
            label,
            available,
            remaining: f.capacity > 1 ? remaining : undefined,
          })),
        };
      }
      return { ...base, slots, reservations: own };
    });
  }

  /** Verifica lugar libre (exclusivo o por cupo) dentro de una transacción. */
  async assertRoom(conn, tenantId, facility, date, startTime, endTime, partySize = 1, excludeId = 0) {
    const occupying = await occupyingClause();
    const [rows] = await conn.query(
      `SELECT COALESCE(SUM(party_size), 0) AS used, COUNT(*) AS n FROM reservations
       WHERE tenant_id = ? AND facility_id = ? AND reservation_date = ? AND ${occupying}
         AND (? < end_time AND ? > start_time) AND id <> ?`,
      [tenantId, facility.id, date, startTime, endTime, excludeId],
    );
    const capacity = Number(facility.capacity) || 1;
    const used = capacity > 1 ? Number(rows[0].used) : Number(rows[0].n);
    if (used + (capacity > 1 ? partySize : 1) > capacity) {
      return false;
    }
    return true;
  }

  async createSeries(tenantId, userId, data, allowedDisciplineIds = null) {
    await this.assertEnabled();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [facRows] = await conn.query(
        `SELECT id, discipline_id, default_price, member_discount_percent, capacity
         FROM facilities WHERE id = ? AND tenant_id = ? AND is_active = 1 FOR UPDATE`,
        [data.facilityId, tenantId],
      );
      const facility = facRows[0];
      if (!facility) throw httpError(404, "Espacio no encontrado en este club");
      if (
        Array.isArray(allowedDisciplineIds) &&
        allowedDisciplineIds.length &&
        !allowedDisciplineIds.includes(facility.discipline_id)
      ) {
        throw httpError(403, "No tenés permisos para operar reservas en esta disciplina");
      }

      let price = Number(facility.default_price);
      if (data.customPrice !== undefined) price = Number(data.customPrice);
      else if (data.memberId && facility.member_discount_percent > 0) {
        const [mem] = await conn.query(
          "SELECT id FROM members WHERE id = ? AND tenant_id = ? AND status = 'active'",
          [data.memberId, tenantId],
        );
        if (mem.length) price = Math.round(price * (1 - facility.member_discount_percent / 100));
      }

      const endDate = addDays(data.startDate, (data.weeks - 1) * 7);
      const [ins] = await conn.query(
        `INSERT INTO reservation_series
          (tenant_id, facility_id, member_id, created_by_user_id, client_name, client_phone,
           weekday, start_time, end_time, start_date, end_date, price)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tenantId,
          facility.id,
          data.memberId || null,
          userId,
          data.clientName,
          data.clientPhone,
          weekdayOf(data.startDate),
          data.startTime,
          data.endTime,
          data.startDate,
          endDate,
          price,
        ],
      );
      const seriesId = ins.insertId;

      const created = [];
      const skipped = [];
      for (let i = 0; i < data.weeks; i++) {
        const date = addDays(data.startDate, i * 7);
        const free = await this.assertRoom(conn, tenantId, facility, date, data.startTime, data.endTime);
        if (!free) {
          skipped.push(date);
          continue;
        }
        await conn.query(
          `INSERT INTO reservations
            (tenant_id, facility_id, member_id, created_by_user_id, client_name, client_phone,
             reservation_date, start_time, end_time, reservation_type, final_price, payment_status,
             notes, series_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'fixed_weekly', ?, 'pending', ?, ?)`,
          [
            tenantId,
            facility.id,
            data.memberId || null,
            userId,
            data.clientName,
            data.clientPhone,
            date,
            data.startTime,
            data.endTime,
            price,
            data.notes || null,
            seriesId,
          ],
        );
        created.push(date);
      }
      if (created.length === 0) {
        throw httpError(409, "Ese horario está ocupado en todas las fechas pedidas");
      }
      await conn.commit();
      return { id: seriesId, price, endDate, created, skipped };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  async listSeries(tenantId) {
    await this.assertEnabled();
    const [rows] = await pool.query(
      `SELECT s.id, s.client_name, s.client_phone, s.weekday,
              TIME_FORMAT(s.start_time, '%H:%i') AS start_time, TIME_FORMAT(s.end_time, '%H:%i') AS end_time,
              s.start_date, s.end_date, s.price, s.status, f.name AS facility_name, d.name AS discipline_name,
              (SELECT COUNT(*) FROM reservations r WHERE r.series_id = s.id AND r.status = 'confirmed'
                 AND r.reservation_date >= ?) AS upcoming
       FROM reservation_series s
       JOIN facilities f ON f.id = s.facility_id
       JOIN disciplines d ON d.id = f.discipline_id
       WHERE s.tenant_id = ? AND s.status = 'active'
       ORDER BY s.weekday, s.start_time`,
      [todayLocal(), tenantId],
    );
    return rows;
  }

  /** Da de baja el turno fijo desde una fecha: cancela los turnos futuros. */
  async cancelSeries(tenantId, seriesId, fromDate) {
    await this.assertEnabled();
    const [res] = await pool.query(
      `UPDATE reservations SET status = 'cancelled'
       WHERE tenant_id = ? AND series_id = ? AND reservation_date >= ? AND status = 'confirmed'`,
      [tenantId, seriesId, fromDate],
    );
    const [upd] = await pool.query(
      "UPDATE reservation_series SET status = 'ended', end_date = LEAST(end_date, ?) WHERE id = ? AND tenant_id = ?",
      [fromDate, seriesId, tenantId],
    );
    if (upd.affectedRows === 0) throw httpError(404, "Turno fijo no encontrado");
    return { cancelled: res.affectedRows };
  }
}

module.exports = new ScheduleRepository();
module.exports.weekdayOf = weekdayOf;
module.exports.toMin = toMin;
