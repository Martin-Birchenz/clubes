const { z } = require("zod");
const paymentsService = require("../services/payments.service.js");
const pool = require("../config/db.js");
const { todayLocal } = require("../utils/dates.js");

const monthsSchema = z.object({ months: z.coerce.number().int().min(1).max(12).default(1) });
const bookingSchema = z.object({
  facilityId: z.coerce.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start: z.string().regex(/^\d{2}:\d{2}$/),
  end: z.string().regex(/^\d{2}:\d{2}$/),
  clientName: z.string().trim().min(2).max(120),
  clientPhone: z.string().trim().min(6).max(40),
  partySize: z.coerce.number().int().min(1).max(50).default(1),
});

class PaymentsController {
  // ── Panel del club ───────────────────────────────────────────────────
  async status(req, res, next) {
    try {
      return res.json({ success: true, data: await paymentsService.status(req.tenantId) });
    } catch (e) {
      next(e);
    }
  }

  async connect(req, res, next) {
    try {
      const url = await paymentsService.startConnect(req.tenantId, req.user.userId);
      return res.json({ success: true, data: { url } });
    } catch (e) {
      next(e);
    }
  }

  async disconnect(req, res, next) {
    try {
      await paymentsService.disconnect(req.tenantId);
      return res.json({ success: true, message: "Mercado Pago desvinculado" });
    } catch (e) {
      next(e);
    }
  }

  async recent(req, res, next) {
    try {
      return res.json({ success: true, data: await paymentsService.listRecent(req.tenantId) });
    } catch (e) {
      next(e);
    }
  }

  /** Link de pago de cuota para mandar al socio (por WhatsApp, por ejemplo). */
  async memberLink(req, res, next) {
    try {
      const { months } = monthsSchema.parse(req.body || {});
      const [[t]] = await pool.query("SELECT slug FROM tenants WHERE id = ?", [req.tenantId]);
      const data = await paymentsService.memberCheckout({
        tenantId: req.tenantId,
        slug: t.slug,
        memberId: Number(req.params.id),
        months,
      });
      return res.status(201).json({ success: true, data });
    } catch (e) {
      next(e);
    }
  }

  // ── Web pública del club ─────────────────────────────────────────────
  async publicMemberCheckout(req, res, next) {
    try {
      const { months } = monthsSchema.parse(req.body || {});
      const dni = String(req.params.dni || "").replace(/\D/g, "");
      const [rows] = await pool.query(
        "SELECT id FROM members WHERE tenant_id = ? AND dni = ? LIMIT 1",
        [req.tenantId, dni],
      );
      if (!rows[0]) return res.status(404).json({ success: false, message: "No encontramos un socio con ese DNI" });
      const data = await paymentsService.memberCheckout({
        tenantId: req.tenantId,
        slug: req.params.slug,
        memberId: rows[0].id,
        months,
      });
      return res.status(201).json({ success: true, data });
    } catch (e) {
      next(e);
    }
  }

  async publicBookingCheckout(req, res, next) {
    try {
      const body = bookingSchema.parse(req.body || {});
      if (body.date < todayLocal()) {
        return res.status(400).json({ success: false, message: "La fecha ya pasó" });
      }
      const data = await paymentsService.bookingCheckout({
        tenantId: req.tenantId,
        slug: req.params.slug,
        ...body,
      });
      return res.status(201).json({ success: true, data });
    } catch (e) {
      next(e);
    }
  }

  async publicStatus(req, res, next) {
    try {
      const ref = String(req.params.ref || "");
      if (!/^[0-9a-f-]{36}$/i.test(ref)) {
        return res.status(400).json({ success: false, message: "Referencia inválida" });
      }
      const paymentId = /^\d{1,20}$/.test(String(req.query.payment_id || "")) ? String(req.query.payment_id) : null;
      const data = await paymentsService.publicStatus(req.tenantId, ref, paymentId);
      return res.json({ success: true, data });
    } catch (e) {
      next(e);
    }
  }

  // ── Mercado Pago → SportCore ─────────────────────────────────────────
  async oauthCallback(req, res) {
    const url = await paymentsService.handleCallback({
      code: req.query.code,
      state: req.query.state,
      error: req.query.error,
    });
    return res.redirect(302, url);
  }

  async webhook(req, res) {
    const tenantId = Number(req.query.t);
    const type = req.query.type || req.query.topic || req.body?.type;
    const dataId = req.query["data.id"] || req.query.id || req.body?.data?.id;

    if (!paymentsService.verifySignature({
      xSignature: req.headers["x-signature"],
      xRequestId: req.headers["x-request-id"],
      dataId: req.query["data.id"] || req.body?.data?.id,
    })) {
      return res.status(401).json({ success: false });
    }
    // Sólo interesan pagos; el resto se confirma para que no se reintente
    if (!Number.isInteger(tenantId) || tenantId <= 0 || type !== "payment" || !/^\d{1,20}$/.test(String(dataId || ""))) {
      return res.status(200).json({ success: true, ignored: true });
    }
    try {
      const result = await paymentsService.handleNotification({ tenantId, paymentId: String(dataId) });
      return res.status(200).json({ success: true, result });
    } catch (err) {
      console.error("[mp] webhook:", err.message);
      // 500 = Mercado Pago reintenta más tarde
      return res.status(500).json({ success: false });
    }
  }
}

module.exports = new PaymentsController();
