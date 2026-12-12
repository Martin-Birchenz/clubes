const { Router } = require("express");
const multer = require("multer");
const memberController = require("../controllers/member.controller.js");
const bookingController = require("../controllers/booking.controller.js");
const accessController = require("../controllers/access.controller.js");
const posController = require("../controllers/pos.controller.js");
const siteController = require("../controllers/site.controller.js");
const scheduleController = require("../controllers/schedule.controller.js");
const paymentsController = require("../controllers/payments.controller.js");
const usersController = require("../controllers/users.controller.js");
const classesController = require("../controllers/classes.controller.js");
const classesSchemas = require("../schemas/classes.schema.js");
const usersSchemas = require("../schemas/users.schema.js");
const { authenticate } = require("../middlewares/auth.middleware.js");
const { requireAdminTenant } = require("../middlewares/tenant.middleware.js");
const { requireModule } = require("../middlewares/rbac.middleware.js");
const { validate } = require("../middlewares/validate.middleware.js");
const {
  createDisciplineSchema,
  createFacilitySchema,
  createReservationSchema,
  facilityConfigSchema,
  createSeriesSchema,
  cancelSeriesSchema,
} = require("../schemas/booking.schema.js");
const s = require("../schemas/admin.schema.js");

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }, // Máx 5MB, 1 archivo
});

// Valida que :id / :posId / :registerId sean enteros positivos
const checkId = (req, res, next, value) => {
  if (!/^\d{1,10}$/.test(value) || Number(value) <= 0) {
    return res.status(400).json({ success: false, message: "Identificador inválido" });
  }
  next();
};
for (const name of ["id", "posId", "registerId"]) router.param(name, checkId);

// Todas las rutas /admin exigen JWT válido, usuario activo y club activo
router.use(authenticate, requireAdminTenant);

const MEMBERS = requireModule("members");
const BOOKINGS = requireModule("bookings");
const CANTEEN = requireModule("canteen");
const ACCESS = requireModule(["access_control", "members"]);
const ADMIN = requireModule("all"); // sólo Administrador General / superadmin

// ── Socios y Tesorería ─────────────────────────────────────────────────
router.get("/members", MEMBERS, (req, res, next) => memberController.list(req, res, next));
router.get("/members/categories", MEMBERS, (req, res, next) =>
  memberController.listCategories(req, res, next),
);
router.post("/members", MEMBERS, validate(s.createMemberSchema), (req, res, next) =>
  memberController.create(req, res, next),
);
router.post("/members/import", MEMBERS, upload.single("file"), (req, res, next) =>
  memberController.importExcel(req, res, next),
);
router.get("/members/:id", MEMBERS, (req, res, next) => memberController.getOne(req, res, next));
router.patch("/members/:id", MEMBERS, validate(s.updateMemberSchema), (req, res, next) =>
  memberController.update(req, res, next),
);
router.post("/members/:id/regenerate-qr", MEMBERS, (req, res, next) =>
  memberController.regenerateQr(req, res, next),
);
router.post("/members/:id/card-code", MEMBERS, (req, res, next) =>
  memberController.cardCode(req, res, next),
);
router.post(
  "/members/:id/payments",
  MEMBERS,
  validate(s.recordPaymentSchema),
  (req, res, next) => memberController.recordPayment(req, res, next),
);

// ── Turnos ─────────────────────────────────────────────────────────────
router.get("/disciplines", BOOKINGS, (req, res, next) =>
  bookingController.listDisciplines(req, res, next),
);
router.post("/disciplines", BOOKINGS, validate(createDisciplineSchema), (req, res, next) =>
  bookingController.createDiscipline(req, res, next),
);
router.get("/facilities", BOOKINGS, (req, res, next) =>
  bookingController.listFacilities(req, res, next),
);
router.post("/facilities", BOOKINGS, validate(createFacilitySchema), (req, res, next) =>
  bookingController.createFacility(req, res, next),
);
router.get("/reservations", BOOKINGS, (req, res, next) =>
  bookingController.listReservations(req, res, next),
);
router.post("/reservations", BOOKINGS, validate(createReservationSchema), (req, res, next) =>
  bookingController.createReservation(req, res, next),
);
router.patch(
  "/reservations/:id",
  BOOKINGS,
  validate(s.updateReservationSchema),
  (req, res, next) => bookingController.updateReservation(req, res, next),
);

// Horarios, disponibilidad y turnos fijos (requiere migración 003)
router.get("/schedule/status", BOOKINGS, (req, res, next) => scheduleController.status(req, res, next));
router.get("/availability", BOOKINGS, (req, res, next) =>
  scheduleController.availability(req, res, next),
);
router.get("/facilities/:id/config", BOOKINGS, (req, res, next) =>
  scheduleController.getConfig(req, res, next),
);
router.put(
  "/facilities/:id/config",
  BOOKINGS,
  validate(facilityConfigSchema),
  (req, res, next) => scheduleController.saveConfig(req, res, next),
);
router.get("/reservation-series", BOOKINGS, (req, res, next) =>
  scheduleController.listSeries(req, res, next),
);
router.post("/reservation-series", BOOKINGS, validate(createSeriesSchema), (req, res, next) =>
  scheduleController.createSeries(req, res, next),
);
router.post(
  "/reservation-series/:id/cancel",
  BOOKINGS,
  validate(cancelSeriesSchema),
  (req, res, next) => scheduleController.cancelSeries(req, res, next),
);

// ── Portería ───────────────────────────────────────────────────────────
router.post("/access/scan", ACCESS, (req, res, next) => accessController.scan(req, res, next));
router.get("/access/logs", ACCESS, (req, res, next) =>
  accessController.recentLogs(req, res, next),
);

// ── Cantina / POS ──────────────────────────────────────────────────────
router.get("/pos", CANTEEN, (req, res, next) => posController.listPos(req, res, next));
router.get("/pos/:posId/status", CANTEEN, (req, res, next) =>
  posController.getStatus(req, res, next),
);
router.post("/pos/:posId/open", CANTEEN, validate(s.openRegisterSchema), (req, res, next) =>
  posController.openRegister(req, res, next),
);
router.post(
  "/pos/registers/:registerId/close",
  CANTEEN,
  validate(s.closeRegisterSchema),
  (req, res, next) => posController.closeRegister(req, res, next),
);
router.post(
  "/pos/:posId/products",
  CANTEEN,
  validate(s.createProductSchema),
  (req, res, next) => posController.createProduct(req, res, next),
);
router.post("/pos/:posId/sales", CANTEEN, validate(s.createSaleSchema), (req, res, next) =>
  posController.createSale(req, res, next),
);
router.post("/pos/expenses", CANTEEN, validate(s.createExpenseSchema), (req, res, next) =>
  posController.createExpense(req, res, next),
);

// ── Sitio institucional (sólo Administrador General) ───────────────────
router.get("/site", (req, res, next) => siteController.getSite(req, res, next));
router.put("/site-content", ADMIN, validate(s.siteContentSchema), (req, res, next) =>
  siteController.updateContent(req, res, next),
);
router.post("/upload", ADMIN, upload.single("image"), (req, res, next) =>
  siteController.uploadImage(req, res, next),
);
router.patch(
  "/disciplines/:id/cms",
  ADMIN,
  validate(s.disciplineCmsSchema),
  (req, res, next) => siteController.updateDisciplineCms(req, res, next),
);
router.get("/faqs", ADMIN, (req, res, next) => siteController.listFaqs(req, res, next));
router.post("/faqs", ADMIN, validate(s.createFaqSchema), (req, res, next) =>
  siteController.createFaq(req, res, next),
);
router.delete("/faqs/:id", ADMIN, (req, res, next) => siteController.deleteFaq(req, res, next));

// ── Mercado Pago ───────────────────────────────────────────────────────
router.get("/mercadopago", (req, res, next) => paymentsController.status(req, res, next));
router.post("/mercadopago/connect", ADMIN, (req, res, next) => paymentsController.connect(req, res, next));
router.delete("/mercadopago", ADMIN, (req, res, next) => paymentsController.disconnect(req, res, next));
router.get("/payments/online", MEMBERS, (req, res, next) => paymentsController.recent(req, res, next));
router.post("/members/:id/payment-link", MEMBERS, (req, res, next) =>
  paymentsController.memberLink(req, res, next),
);

// ── Escuelitas y clases ────────────────────────────────────────────────
// Profesores (classes) toman asistencia; armar grupos y cobrar es de secretaría/tesorería.
const CLASSES = requireModule(["classes", "bookings", "members"]);
const CLASSES_ADMIN = requireModule(["bookings", "members"]);
router.get("/classes/features", CLASSES, classesController.features);
router.get("/classes/groups", CLASSES, classesController.listGroups);
router.post("/classes/groups", CLASSES_ADMIN, validate(classesSchemas.createGroupSchema), classesController.createGroup);
router.patch("/classes/groups/:id", CLASSES_ADMIN, validate(classesSchemas.updateGroupSchema), classesController.updateGroup);
router.get("/classes/groups/:id/students", CLASSES, classesController.listStudents);
router.post("/classes/groups/:id/students", CLASSES_ADMIN, validate(classesSchemas.createStudentSchema), classesController.addStudent);
router.patch("/classes/students/:id", CLASSES_ADMIN, validate(classesSchemas.updateStudentSchema), classesController.updateStudent);
router.get("/classes/groups/:id/attendance", CLASSES, classesController.getAttendance);
router.put("/classes/groups/:id/attendance", CLASSES, validate(classesSchemas.attendanceSchema), classesController.saveAttendance);
router.post(
  "/classes/students/:id/payments",
  requireModule(["members", "finance"]),
  validate(classesSchemas.studentPaymentSchema),
  classesController.recordPayment,
);

// ── Avisos de vencimiento ──────────────────────────────────────────────
const noticesController = require("../controllers/notices.controller.js");
router.get("/notices", MEMBERS, noticesController.list);
router.post("/notices/sent", MEMBERS, noticesController.markSent);

// ── Usuarios del club (sólo Administrador General) ─────────────────────
router.get("/roles", ADMIN, (req, res, next) => usersController.roles(req, res, next));
router.get("/users", ADMIN, (req, res, next) => usersController.list(req, res, next));
router.post("/users", ADMIN, validate(usersSchemas.createUserSchema), (req, res, next) =>
  usersController.create(req, res, next),
);
router.patch("/users/:id", ADMIN, validate(usersSchemas.updateUserSchema), (req, res, next) =>
  usersController.update(req, res, next),
);
router.post("/users/:id/password", ADMIN, validate(usersSchemas.resetPasswordSchema), (req, res, next) =>
  usersController.resetPassword(req, res, next),
);

// ── Dashboard ──────────────────────────────────────────────────────────
router.get("/dashboard/summary", (req, res, next) =>
  siteController.dashboardSummary(req, res, next),
);

module.exports = router;
