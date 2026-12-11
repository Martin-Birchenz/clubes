const scheduleRepository = require("../repositories/schedule.repository.js");
const { todayLocal } = require("../utils/dates.js");

const allowed = (req) =>
  ["superadmin", "club_admin"].includes(req.user.roleCode)
    ? null
    : req.user.permissions?.discipline_ids || null;

const validDate = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : todayLocal());

class ScheduleController {
  async status(req, res, next) {
    try {
      return res.json({ success: true, data: { enabled: await scheduleRepository.isEnabled() } });
    } catch (error) {
      next(error);
    }
  }

  async availability(req, res, next) {
    try {
      const date = validDate(req.query.date);
      const data = await scheduleRepository.getDayAvailability(req.tenantId, date, {
        facilityId: Number(req.query.facilityId) || null,
        disciplineId: Number(req.query.disciplineId) || null,
        allowedDisciplineIds: allowed(req),
      });
      return res.json({ success: true, data: { date, facilities: data } });
    } catch (error) {
      next(error);
    }
  }

  async getConfig(req, res, next) {
    try {
      const data = await scheduleRepository.getFacilityConfig(req.tenantId, Number(req.params.id));
      return res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async saveConfig(req, res, next) {
    try {
      const data = await scheduleRepository.saveFacilityConfig(
        req.tenantId,
        Number(req.params.id),
        req.body,
      );
      return res.json({ success: true, message: "Horarios guardados", data });
    } catch (error) {
      next(error);
    }
  }

  async listSeries(req, res, next) {
    try {
      return res.json({ success: true, data: await scheduleRepository.listSeries(req.tenantId) });
    } catch (error) {
      next(error);
    }
  }

  async createSeries(req, res, next) {
    try {
      const result = await scheduleRepository.createSeries(
        req.tenantId,
        req.user.userId,
        req.body,
        allowed(req),
      );
      const msg = result.skipped.length
        ? `Turno fijo creado: ${result.created.length} fechas reservadas, ${result.skipped.length} ya estaban ocupadas`
        : `Turno fijo creado: ${result.created.length} fechas reservadas`;
      return res.status(201).json({ success: true, message: msg, data: result });
    } catch (error) {
      next(error);
    }
  }

  async cancelSeries(req, res, next) {
    try {
      const result = await scheduleRepository.cancelSeries(
        req.tenantId,
        Number(req.params.id),
        req.body.fromDate,
      );
      return res.json({
        success: true,
        message: `Turno fijo dado de baja (${result.cancelled} turnos futuros cancelados)`,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /** Web pública del club: turnos libres por espacio, sin datos de terceros. */
  async publicAvailability(req, res, next) {
    try {
      const date = validDate(req.query.date);
      if (!(await scheduleRepository.isEnabled())) {
        return res.json({ success: true, data: { date, enabled: false, facilities: [] } });
      }
      const facilities = await scheduleRepository.getDayAvailability(req.tenantId, date, {
        disciplineId: Number(req.query.disciplineId) || null,
        publicOnly: true,
      });
      return res.json({
        success: true,
        data: { date, enabled: true, facilities: facilities.filter((f) => f.hasHours) },
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ScheduleController();
