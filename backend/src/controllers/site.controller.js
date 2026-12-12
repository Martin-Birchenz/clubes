const pool = require("../config/db.js");
const cloudinary = require("../config/cloudinary.js");
const { definedOnly } = require("../schemas/admin.schema.js");
const { EFFECTIVE_STATUS_SQL } = require("../utils/memberStatus.js");
const { todayLocal } = require("../utils/dates.js");
const { hasColumn } = require("../utils/schemaCaps.js");

// Campo de la API -> columna de tenant_config (lista blanca)
const SITE_FIELDS = {
  logoUrl: "logo_url",
  heroBannerUrl: "hero_banner_url",
  heroSubtitle: "hero_subtitle",
  foundedYear: "founded_year",
  historyTitle: "history_title",
  historyText: "history_text",
  historyImageUrl: "history_image_url",
  address: "address",
  bankAlias: "bank_alias",
  bankCbu: "bank_cbu",
  bankHolderName: "bank_holder_name",
  whatsappSecretary: "whatsapp_secretary",
  instagramUrl: "instagram_url",
  facebookUrl: "facebook_url",
  primaryColor: "primary_color",
  secondaryColor: "secondary_color",
};

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

class SiteController {
  /** Datos del club + contenido actual del sitio (para precargar el editor). */
  async getSite(req, res, next) {
    try {
      const withPattern = await hasColumn("tenant_config", "header_pattern");
      const columns = [
        ...Object.values(SITE_FIELDS).map((c) => `tc.${c}`),
        withPattern ? "tc.header_pattern" : "'liso' AS header_pattern",
      ].join(", ");
      const [rows] = await pool.query(
        `SELECT t.id, t.name, t.short_name, t.slug, t.plan_tier, t.subscription_status,
                tc.has_memberships, tc.has_canteen, tc.has_bookings, tc.has_store,
                tc.has_colonia, tc.has_qr_access, tc.has_subcommissions,
                ${columns}
         FROM tenants t
         LEFT JOIN tenant_config tc ON tc.tenant_id = t.id
         WHERE t.id = ?
         LIMIT 1`,
        [req.tenantId],
      );
      if (!rows[0]) {
        return res.status(404).json({ success: false, message: "Club no encontrado" });
      }
      const r = rows[0];
      const content = {};
      for (const [field, column] of Object.entries(SITE_FIELDS)) {
        content[field] = r[column] ?? null;
      }
      content.headerPattern = r.header_pattern || "liso";
      return res.status(200).json({
        success: true,
        data: {
          tenant: {
            id: r.id,
            name: r.name,
            shortName: r.short_name,
            slug: r.slug,
            planTier: r.plan_tier,
            subscriptionStatus: r.subscription_status,
          },
          flags: {
            hasMemberships: Boolean(r.has_memberships),
            hasCanteen: Boolean(r.has_canteen),
            hasBookings: Boolean(r.has_bookings),
            hasStore: Boolean(r.has_store),
            hasColonia: Boolean(r.has_colonia),
            hasQrAccess: Boolean(r.has_qr_access),
            hasSubcommissions: Boolean(r.has_subcommissions),
          },
          content,
          features: { headerPattern: withPattern },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /** Actualización parcial: sólo cambia los campos enviados (antes vaciaba el resto). */
  async updateContent(req, res, next) {
    try {
      const data = definedOnly(req.body);
      const sets = [];
      const params = [];
      if (data.headerPattern !== undefined) {
        if (await hasColumn("tenant_config", "header_pattern")) {
          sets.push("header_pattern = ?");
          params.push(data.headerPattern);
        }
        delete data.headerPattern; // sin la migración 002 se ignora
      }
      for (const [field, value] of Object.entries(data)) {
        sets.push(`${SITE_FIELDS[field]} = ?`);
        params.push(value);
      }
      if (sets.length === 0) {
        return res.status(400).json({ success: false, message: "No hay cambios para guardar" });
      }
      params.push(req.tenantId);
      const [result] = await pool.query(
        `UPDATE tenant_config SET ${sets.join(", ")} WHERE tenant_id = ?`,
        params,
      );
      if (result.affectedRows === 0) {
        return res
          .status(404)
          .json({ success: false, message: "El club no tiene configuración inicial" });
      }
      return res
        .status(200)
        .json({ success: true, message: "Sitio institucional actualizado" });
    } catch (error) {
      next(error);
    }
  }

  async uploadImage(req, res, next) {
    try {
      if (!req.file) {
        return res
          .status(400)
          .json({ success: false, message: "No se envió ninguna imagen" });
      }
      if (!ALLOWED_IMAGE_TYPES.includes(req.file.mimetype)) {
        return res.status(415).json({
          success: false,
          message: "Formato no permitido. Subí una imagen JPG, PNG, WEBP o GIF",
        });
      }
      const base64Image = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
      const result = await cloudinary.uploader.upload(base64Image, {
        folder: `core_deportivo/tenant_${req.tenantId}`,
        resource_type: "image",
        transformation: [{ width: 1400, height: 1400, crop: "limit" }],
      });
      return res.status(200).json({ success: true, url: result.secure_url });
    } catch (error) {
      next(error);
    }
  }

  async updateDisciplineCms(req, res, next) {
    try {
      const data = definedOnly(req.body);
      const map = { description: "description", imageUrl: "image_url", scheduleInfo: "schedule_info" };
      const sets = Object.keys(data).map((k) => `${map[k]} = ?`);
      if (sets.length === 0) {
        return res.status(400).json({ success: false, message: "No hay cambios para guardar" });
      }
      const [result] = await pool.query(
        `UPDATE disciplines SET ${sets.join(", ")} WHERE id = ? AND tenant_id = ?`,
        [...Object.values(data), Number(req.params.id), req.tenantId],
      );
      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: "Disciplina no encontrada" });
      }
      return res.status(200).json({ success: true, message: "Disciplina actualizada" });
    } catch (error) {
      next(error);
    }
  }

  async listFaqs(req, res, next) {
    try {
      const [rows] = await pool.query(
        "SELECT id, question, answer, sort_order FROM tenant_faqs WHERE tenant_id = ? ORDER BY sort_order ASC, id ASC",
        [req.tenantId],
      );
      return res.status(200).json({ success: true, data: rows });
    } catch (error) {
      next(error);
    }
  }

  async createFaq(req, res, next) {
    try {
      const { question, answer } = req.body;
      const [[{ nextOrder }]] = await pool.query(
        "SELECT COALESCE(MAX(sort_order), -1) + 1 AS nextOrder FROM tenant_faqs WHERE tenant_id = ?",
        [req.tenantId],
      );
      const [ins] = await pool.query(
        "INSERT INTO tenant_faqs (tenant_id, question, answer, sort_order) VALUES (?, ?, ?, ?)",
        [req.tenantId, question, answer, nextOrder],
      );
      return res.status(201).json({
        success: true,
        data: { id: ins.insertId, question, answer, sort_order: nextOrder },
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteFaq(req, res, next) {
    try {
      const [result] = await pool.query(
        "DELETE FROM tenant_faqs WHERE id = ? AND tenant_id = ?",
        [Number(req.params.id), req.tenantId],
      );
      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: "FAQ no encontrada" });
      }
      return res.status(200).json({ success: true, message: "FAQ eliminada" });
    } catch (error) {
      next(error);
    }
  }

  /** Dashboard ejecutivo: métricas consolidadas con fechas en hora argentina. */
  async dashboardSummary(req, res, next) {
    try {
      const tenantId = req.tenantId;
      const today = todayLocal();
      const monthStart = `${today.slice(0, 7)}-01`;
      const in7days = new Date(`${today}T12:00:00Z`);
      in7days.setUTCDate(in7days.getUTCDate() + 7);
      const in7 = in7days.toISOString().slice(0, 10);

      const [[membersStats]] = await pool.query(
        `SELECT
           COUNT(*) AS total,
           COALESCE(SUM(x.status = 'active'), 0) AS active_count,
           COALESCE(SUM(x.status = 'debtor'), 0) AS debtor_count,
           COALESCE(SUM(x.status = 'suspended'), 0) AS suspended_count,
           COALESCE(SUM(x.status = 'active' AND x.is_exempt = 0 AND x.paid_until BETWEEN ? AND ?), 0) AS expiring_soon_count
         FROM (
           SELECT ${EFFECTIVE_STATUS_SQL} AS status, m.paid_until, mc.is_exempt
           FROM members m JOIN member_categories mc ON mc.id = m.category_id
           WHERE m.tenant_id = ? AND m.status <> 'inactive'
         ) AS x`,
        [today, in7, today, tenantId],
      );

      // Rango sobre created_at (TIMESTAMP en UTC): mes argentino = UTC-3
      const [[monthlyFees]] = await pool.query(
        `SELECT COALESCE(SUM(amount), 0) AS total_collected, COUNT(*) AS payments_count
         FROM member_payments
         WHERE tenant_id = ?
           AND created_at >= CONVERT_TZ(?, '-03:00', '+00:00')
           AND created_at <  CONVERT_TZ(DATE_ADD(?, INTERVAL 1 MONTH), '-03:00', '+00:00')`,
        [tenantId, `${monthStart} 00:00:00`, `${monthStart} 00:00:00`],
      );

      const [[todayReservations]] = await pool.query(
        `SELECT COUNT(*) AS count
         FROM reservations
         WHERE tenant_id = ? AND reservation_date = ? AND status != 'cancelled'`,
        [tenantId, today],
      );

      // Socios que vencen en los próximos 7 días (para avisar)
      const [expiringMembers] = await pool.query(
        `SELECT m.id, m.member_number, m.first_name, m.last_name, m.phone,
                m.paid_until, mc.name AS category_name, mc.monthly_fee
         FROM members m JOIN member_categories mc ON mc.id = m.category_id
         WHERE m.tenant_id = ? AND m.status NOT IN ('suspended','inactive')
           AND mc.is_exempt = 0 AND m.paid_until BETWEEN ? AND ?
         ORDER BY m.paid_until ASC, m.last_name ASC
         LIMIT 8`,
        [tenantId, today, in7],
      );

      // Turnos de hoy (no cancelados), en orden horario
      const [upcomingReservations] = await pool.query(
        `SELECT r.id, DATE_FORMAT(r.start_time, '%H:%i') AS start_time,
                DATE_FORMAT(r.end_time, '%H:%i') AS end_time, r.client_name,
                r.reservation_type, r.payment_status, r.final_price, r.deposit_paid,
                f.name AS facility_name, d.id AS discipline_id, d.name AS discipline_name
         FROM reservations r
         JOIN facilities f ON f.id = r.facility_id
         JOIN disciplines d ON d.id = f.discipline_id
         WHERE r.tenant_id = ? AND r.reservation_date = ? AND r.status = 'confirmed'
         ORDER BY r.start_time ASC
         LIMIT 30`,
        [tenantId, today],
      );

      const [[openCanteen]] = await pool.query(
        `SELECT COALESCE(SUM(expected_cash), 0) AS cash_in_registers, COUNT(*) AS open_boxes
         FROM cash_registers
         WHERE tenant_id = ? AND status = 'open'`,
        [tenantId],
      );

      // Cada rol ve sólo lo de sus módulos (ej. cantina no ve la recaudación de cuotas)
      const mods = req.user.permissions?.modules || [];
      const full = ["superadmin", "club_admin"].includes(req.user.roleCode) || mods.includes("all");
      const can = (...m) => full || m.some((x) => mods.includes(x));
      const seesMembers = can("members", "finance");
      const seesBookings = can("bookings");
      const seesCanteen = can("canteen", "finance");

      return res.status(200).json({
        success: true,
        data: {
          date: today,
          visibility: { members: seesMembers, bookings: seesBookings, canteen: seesCanteen },
          ...(seesMembers
            ? {
                members: membersStats,
                monthlyFeesCollected: Number(monthlyFees?.total_collected || 0),
                monthlyPaymentsCount: Number(monthlyFees?.payments_count || 0),
                expiringMembers,
              }
            : {}),
          ...(seesBookings
            ? { todayReservationsCount: Number(todayReservations?.count || 0), upcomingReservations }
            : {}),
          ...(seesCanteen ? { canteen: openCanteen } : {}),
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new SiteController();
