const tenantService = require("../services/tenant.service.js");
const tenantRepository = require("../repositories/tenant.repository.js");

class TenantController {
  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const result = await tenantService.login(email, password);
      return res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async getPublicBootstrap(req, res, next) {
    try {
      const data = await tenantService.getPublicBootstrap(req.params.slug);
      return res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async listTenants(req, res, next) {
    try {
      const tenants = await tenantRepository.getAllTenants();
      return res.status(200).json({ success: true, data: tenants });
    } catch (error) {
      next(error);
    }
  }

  async createTenant(req, res, next) {
    try {
      const created = await tenantService.createTenantWithSeed(req.body);
      return res.status(201).json({
        success: true,
        message: "Club dado de alta con roles, categorías y admin inicial",
        data: created,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { subscriptionStatus, nextBillingDate } = req.body;
      const updated = await tenantRepository.updateSubscriptionStatus(
        Number(id),
        subscriptionStatus,
        nextBillingDate ?? null,
      );
      if (!updated) {
        return res
          .status(404)
          .json({ success: false, message: "Club no encontrado" });
      }
      return res
        .status(200)
        .json({ success: true, message: "Estado de suscripción actualizado" });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Baja definitiva de un club (superadmin). Protecciones: el club no puede
   * estar activo y hay que escribir su identificador (slug) para confirmar.
   */
  async remove(req, res, next) {
    try {
      const tenantId = Number(req.params.id);
      const tenant = await tenantRepository.findTenantById(tenantId);
      if (!tenant) {
        return res.status(404).json({ success: false, message: "Club no encontrado" });
      }
      if (tenant.subscription_status === "active") {
        return res.status(409).json({
          success: false,
          message: "El club está activo. Suspendelo primero y después eliminalo.",
        });
      }
      if (String(req.body?.confirmSlug || "").trim() !== tenant.slug) {
        return res.status(400).json({
          success: false,
          message: `Para confirmar escribí exactamente: ${tenant.slug}`,
        });
      }
      const deleted = await tenantRepository.deleteTenantCascade(tenantId);
      console.warn(`[superadmin] club ${tenant.id} (${tenant.slug}) eliminado por usuario ${req.user.userId}`, deleted);
      return res.json({ success: true, message: `Club "${tenant.name}" eliminado`, data: { deleted } });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TenantController();
