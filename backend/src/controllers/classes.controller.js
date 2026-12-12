const repo = require("../repositories/classes.repository.js");
const { todayLocal } = require("../utils/dates.js");

const wrap = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (e) {
    next(e);
  }
};

module.exports = {
  features: wrap(async (req, res) => res.json({ success: true, data: await repo.features() })),
  listGroups: wrap(async (req, res) => res.json({ success: true, data: await repo.listGroups(req.tenantId) })),
  createGroup: wrap(async (req, res) =>
    res.status(201).json({ success: true, message: "Grupo creado", data: await repo.createGroup(req.tenantId, req.body) }),
  ),
  updateGroup: wrap(async (req, res) =>
    res.json({ success: true, message: "Grupo actualizado", data: await repo.updateGroup(req.tenantId, Number(req.params.id), req.body) }),
  ),
  listStudents: wrap(async (req, res) =>
    res.json({ success: true, data: await repo.listStudents(req.tenantId, Number(req.params.id)) }),
  ),
  addStudent: wrap(async (req, res) => {
    const r = await repo.addStudent(req.tenantId, Number(req.params.id), req.body);
    res.status(201).json({
      success: true,
      message: r.memberId ? "Alumno inscripto (es socio del club)" : "Alumno inscripto",
      data: r,
    });
  }),
  updateStudent: wrap(async (req, res) => {
    await repo.updateStudent(req.tenantId, Number(req.params.id), req.body);
    res.json({ success: true, message: "Alumno actualizado" });
  }),
  getAttendance: wrap(async (req, res) => {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date || "")) ? req.query.date : todayLocal();
    res.json({ success: true, data: await repo.getAttendance(req.tenantId, Number(req.params.id), date) });
  }),
  saveAttendance: wrap(async (req, res) => {
    const r = await repo.saveAttendance(req.tenantId, Number(req.params.id), req.user.userId, req.body.date, req.body.presentIds);
    res.json({ success: true, message: `Asistencia guardada: ${r.present} ${r.present === 1 ? "presente" : "presentes"}, ${r.absent} ${r.absent === 1 ? "ausente" : "ausentes"}`, data: r });
  }),
  recordPayment: wrap(async (req, res) => {
    const r = await repo.recordPayment(req.tenantId, Number(req.params.id), req.user.userId, req.body);
    res.status(201).json({ success: true, message: "Cuota de la actividad cobrada", data: r });
  }),
};
