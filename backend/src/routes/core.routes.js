const { Router } = require("express");
const tenantController = require("../controllers/tenant.controller.js");
const { authenticate } = require("../middlewares/auth.middleware.js");
const { requireSuperAdmin } = require("../middlewares/rbac.middleware.js");
const { validate } = require("../middlewares/validate.middleware.js");
const {
  loginSchema,
  createTenantSchema,
} = require("../schemas/tenant.schema.js");
const { updateTenantStatusSchema } = require("../schemas/admin.schema.js");
const { loginLimiter, publicLimiter, memberLookupLimiter } = require("../middlewares/rateLimit.middleware.js");
const { resolvePublicTenant } = require("../middlewares/tenant.middleware.js");
const publicMemberController = require("../controllers/publicMember.controller.js");
const publicBookingController = require("../controllers/publicBooking.controller.js");
const scheduleController = require("../controllers/schedule.controller.js");
const paymentsController = require("../controllers/payments.controller.js");

const router = Router();

// Auth
router.post("/auth/login", loginLimiter, validate(loginSchema), (req, res, next) =>
  tenantController.login(req, res, next),
);

// Público (Modo Camaleón + Feature Flags)
router.get("/public/c/:slug/bootstrap", publicLimiter, (req, res, next) =>
  tenantController.getPublicBootstrap(req, res, next),
);

// SuperAdmin (Tu consola comercial)
router.get(
  "/superadmin/tenants",
  authenticate,
  requireSuperAdmin,
  (req, res, next) => tenantController.listTenants(req, res, next),
);
router.post(
  "/superadmin/tenants",
  authenticate,
  requireSuperAdmin,
  validate(createTenantSchema),
  (req, res, next) => tenantController.createTenant(req, res, next),
);
router.delete(
  "/superadmin/tenants/:id",
  authenticate,
  requireSuperAdmin,
  (req, res, next) => tenantController.remove(req, res, next),
);

router.patch(
  "/superadmin/tenants/:id/status",
  authenticate,
  requireSuperAdmin,
  validate(updateTenantStatusSchema),
  (req, res, next) => tenantController.updateStatus(req, res, next),
);
router.get(
  "/public/c/:slug/members/:dni",
  memberLookupLimiter,
  resolvePublicTenant,
  (req, res, next) => publicMemberController.lookupByDni(req, res, next),
);

// Carnet protegido con código (migración 005)
router.post("/public/c/:slug/members/:dni/card", memberLookupLimiter, resolvePublicTenant, (req, res, next) =>
  publicMemberController.unlockCard(req, res, next),
);
router.post("/public/c/:slug/my-card", publicLimiter, resolvePublicTenant, (req, res, next) =>
  publicMemberController.myCard(req, res, next),
);

// Cambio de la propia contraseña (cualquier usuario logueado)
router.post(
  "/auth/change-password",
  loginLimiter,
  authenticate,
  validate(require("../schemas/users.schema.js").changeOwnPasswordSchema),
  (req, res, next) => require("../controllers/users.controller.js").changeOwnPassword(req, res, next),
);

// ── Mercado Pago ───────────────────────────────────────────────────────
router.get("/mercadopago/oauth/callback", publicLimiter, (req, res) =>
  paymentsController.oauthCallback(req, res),
);
router.post("/mercadopago/webhook", (req, res) => paymentsController.webhook(req, res));
router.post(
  "/public/c/:slug/members/:dni/checkout",
  memberLookupLimiter,
  resolvePublicTenant,
  (req, res, next) => paymentsController.publicMemberCheckout(req, res, next),
);
router.post(
  "/public/c/:slug/bookings/checkout",
  memberLookupLimiter,
  resolvePublicTenant,
  (req, res, next) => paymentsController.publicBookingCheckout(req, res, next),
);
router.get("/public/c/:slug/payments/:ref", publicLimiter, resolvePublicTenant, (req, res, next) =>
  paymentsController.publicStatus(req, res, next),
);

router.get(
  "/public/c/:slug/bookings/slots",
  publicLimiter,
  resolvePublicTenant,
  (req, res, next) => scheduleController.publicAvailability(req, res, next),
);

router.get(
  "/public/c/:slug/bookings/availability",
  publicLimiter,
  resolvePublicTenant,
  (req, res, next) => publicBookingController.getAvailability(req, res, next),
);

module.exports = router;
