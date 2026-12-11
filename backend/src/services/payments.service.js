const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const pool = require("../config/db.js");
const { mp } = require("./mercadopago.client.js");
const { encryptSecret, decryptSecret } = require("../utils/crypto.js");
const { hasColumn } = require("../utils/schemaCaps.js");
const { httpError } = require("../utils/httpError.js");
const memberRepository = require("../repositories/member.repository.js");
const scheduleRepository = require("../repositories/schedule.repository.js");
const { displayTime } = require("../utils/slots.js");

const HOLD_MINUTES = 20; // tiempo para pagar la seña antes de liberar el turno
const REFRESH_MARGIN_DAYS = 15;

const trimUrl = (u) => (u || "").trim().replace(/\/+$/, "");

/** Configuración de la plataforma (variables de entorno de MB Software). */
function platform() {
  const cfg = {
    clientId: process.env.MP_CLIENT_ID,
    clientSecret: process.env.MP_CLIENT_SECRET,
    apiUrl: trimUrl(process.env.PUBLIC_API_URL),
    frontendUrl: trimUrl(process.env.FRONTEND_URL),
    usePkce: process.env.MP_USE_PKCE === "true",
    testToken: process.env.MP_TEST_TOKEN === "true",
    webhookSecret: process.env.MP_WEBHOOK_SECRET || null,
  };
  cfg.ready = Boolean(
    cfg.clientId && cfg.clientSecret && cfg.apiUrl && cfg.frontendUrl && process.env.MP_TOKEN_KEY,
  );
  cfg.redirectUri = `${cfg.apiUrl}/api/v1/mercadopago/oauth/callback`;
  return cfg;
}

const isHttps = (u) => /^https:\/\//i.test(u || "");

class PaymentsService {
  /** Requiere la migración 004. */
  async isEnabled() {
    return hasColumn("tenant_config", "mp_connected_at");
  }

  async assertEnabled() {
    if (!(await this.isEnabled())) {
      throw httpError(409, "Falta aplicar la actualización de base de datos 004 (Mercado Pago).");
    }
  }

  async isTenantConnected(tenantId) {
    if (!(await this.isEnabled())) return false;
    const [rows] = await pool.query(
      "SELECT mp_access_token FROM tenant_config WHERE tenant_id = ? AND mp_connected_at IS NOT NULL",
      [tenantId],
    );
    return Boolean(rows[0]?.mp_access_token) && platform().ready;
  }

  async status(tenantId) {
    const enabled = await this.isEnabled();
    const cfg = platform();
    if (!enabled) return { enabled, configured: cfg.ready, connected: false };
    const [rows] = await pool.query(
      `SELECT mp_user_id, mp_connected_at, mp_token_expires_at, mp_access_token IS NOT NULL AS has_token
       FROM tenant_config WHERE tenant_id = ?`,
      [tenantId],
    );
    const r = rows[0] || {};
    return {
      enabled,
      configured: cfg.ready,
      connected: Boolean(r.has_token && r.mp_connected_at),
      mpUserId: r.mp_user_id || null,
      connectedAt: r.mp_connected_at || null,
      testMode: cfg.testToken,
    };
  }

  // ── Vinculación de la cuenta del club (OAuth) ─────────────────────────
  async startConnect(tenantId, userId) {
    await this.assertEnabled();
    const cfg = platform();
    if (!cfg.ready) {
      throw httpError(
        409,
        "Mercado Pago todavía no está configurado en la plataforma (faltan MP_CLIENT_ID, MP_CLIENT_SECRET, MP_TOKEN_KEY, PUBLIC_API_URL o FRONTEND_URL).",
      );
    }
    let codeVerifier;
    let codeChallenge;
    if (cfg.usePkce) {
      codeVerifier = crypto.randomBytes(48).toString("base64url");
      codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");
    }
    // El state viaja por el navegador: va firmado y el verifier cifrado
    const state = jwt.sign(
      { p: "mp_oauth", tid: tenantId, uid: userId, cv: codeVerifier ? encryptSecret(codeVerifier) : null },
      process.env.JWT_SECRET,
      { expiresIn: "10m", algorithm: "HS256" },
    );
    return mp.authorizationUrl({
      clientId: cfg.clientId,
      redirectUri: cfg.redirectUri,
      state,
      codeChallenge,
    });
  }

  /** Devuelve la URL del panel a la que redirigir al usuario. */
  async handleCallback({ code, state, error }) {
    const cfg = platform();
    const back = (result) => `${cfg.frontendUrl}/admin/sitio?mp=${result}`;
    let payload;
    try {
      payload = jwt.verify(String(state || ""), process.env.JWT_SECRET, { algorithms: ["HS256"] });
      if (payload.p !== "mp_oauth") throw new Error("state inválido");
    } catch {
      return back("invalid");
    }
    if (error || !code) return back("cancelled");

    try {
      const token = await mp.exchangeCode({
        clientId: cfg.clientId,
        clientSecret: cfg.clientSecret,
        code: String(code),
        redirectUri: cfg.redirectUri,
        codeVerifier: payload.cv ? decryptSecret(payload.cv) : undefined,
        testToken: cfg.testToken,
      });
      await this.saveTokens(payload.tid, token);
      return back("ok");
    } catch (err) {
      console.error("[mp] oauth callback:", err.message);
      return back("error");
    }
  }

  async saveTokens(tenantId, token) {
    const expiresIn = Number(token.expires_in) || 180 * 24 * 3600;
    await pool.query(
      `UPDATE tenant_config SET
         mp_access_token = ?, mp_refresh_token = ?, mp_user_id = ?, mp_public_key = COALESCE(?, mp_public_key),
         mp_token_expires_at = DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND),
         mp_connected_at = COALESCE(mp_connected_at, UTC_TIMESTAMP())
       WHERE tenant_id = ?`,
      [
        encryptSecret(token.access_token),
        token.refresh_token ? encryptSecret(token.refresh_token) : null,
        token.user_id ? String(token.user_id) : null,
        token.public_key || null,
        expiresIn,
        tenantId,
      ],
    );
  }

  async disconnect(tenantId) {
    await this.assertEnabled();
    await pool.query(
      `UPDATE tenant_config SET mp_access_token = NULL, mp_refresh_token = NULL, mp_user_id = NULL,
         mp_token_expires_at = NULL, mp_connected_at = NULL, mp_public_key = NULL
       WHERE tenant_id = ?`,
      [tenantId],
    );
  }

  /** Access token vigente del club; lo renueva si está por vencer. */
  async getAccessToken(tenantId) {
    await this.assertEnabled();
    const [rows] = await pool.query(
      `SELECT mp_access_token, mp_refresh_token,
              mp_token_expires_at < DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? DAY) AS needs_refresh
       FROM tenant_config WHERE tenant_id = ?`,
      [REFRESH_MARGIN_DAYS, tenantId],
    );
    const r = rows[0];
    if (!r?.mp_access_token) {
      throw httpError(409, "El club no tiene Mercado Pago vinculado");
    }
    if (Number(r.needs_refresh) === 1 && r.mp_refresh_token) {
      const cfg = platform();
      try {
        const token = await mp.refreshToken({
          clientId: cfg.clientId,
          clientSecret: cfg.clientSecret,
          refreshToken: decryptSecret(r.mp_refresh_token),
        });
        await this.saveTokens(tenantId, token);
        return token.access_token;
      } catch (err) {
        console.error("[mp] refresh token:", err.message);
      }
    }
    return decryptSecret(r.mp_access_token);
  }

  // ── Cobros ────────────────────────────────────────────────────────────
  async createCheckout({ tenantId, slug, kind, memberId = null, reservationId = null, months = null, amount, description, holdMinutes = null }) {
    const cfg = platform();
    const token = await this.getAccessToken(tenantId);
    const reference = crypto.randomUUID();
    await pool.query(
      `INSERT INTO online_payments (tenant_id, kind, reference, member_id, reservation_id, months, amount, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [tenantId, kind, reference, memberId, reservationId, months, amount, description.slice(0, 200)],
    );

    const back = `${cfg.frontendUrl}/c/${slug}/pago?ref=${reference}`;
    const preference = {
      items: [
        {
          id: kind,
          title: description.slice(0, 250),
          quantity: 1,
          currency_id: "ARS",
          unit_price: Number(amount),
          category_id: "services",
        },
      ],
      external_reference: reference,
      back_urls: { success: back, pending: back, failure: back },
      ...(isHttps(back) ? { auto_return: "approved" } : {}),
      notification_url: `${cfg.apiUrl}/api/v1/mercadopago/webhook?t=${tenantId}&source_news=webhooks`,
      statement_descriptor: "CLUB",
      binary_mode: kind === "reservation_deposit", // la seña se aprueba o se rechaza, sin pendientes
      ...(kind === "reservation_deposit"
        ? {
            payment_methods: { excluded_payment_types: [{ id: "ticket" }, { id: "atm" }] },
          }
        : {}),
      ...(holdMinutes
        ? {
            expires: true,
            expiration_date_from: new Date().toISOString(),
            expiration_date_to: new Date(Date.now() + holdMinutes * 60_000).toISOString(),
          }
        : {}),
    };

    try {
      const pref = await mp.createPreference(token, preference, reference);
      const initPoint = cfg.testToken ? pref.sandbox_init_point || pref.init_point : pref.init_point;
      await pool.query(
        "UPDATE online_payments SET mp_preference_id = ?, init_point = ? WHERE reference = ?",
        [pref.id || null, initPoint, reference],
      );
      return { reference, initPoint };
    } catch (err) {
      await pool.query("UPDATE online_payments SET status = 'cancelled', notes = ? WHERE reference = ?", [
        "No se pudo crear el cobro en Mercado Pago",
        reference,
      ]);
      throw err;
    }
  }

  async memberCheckout({ tenantId, slug, memberId, months }) {
    await this.assertEnabled();
    const [rows] = await pool.query(
      `SELECT m.id, m.first_name, m.last_name, m.member_number, m.status, mc.name AS category_name,
              mc.monthly_fee, mc.is_exempt, t.short_name
       FROM members m JOIN member_categories mc ON mc.id = m.category_id
       JOIN tenants t ON t.id = m.tenant_id
       WHERE m.id = ? AND m.tenant_id = ?`,
      [memberId, tenantId],
    );
    const m = rows[0];
    if (!m) throw httpError(404, "Socio no encontrado");
    if (m.is_exempt) throw httpError(400, "Tu categoría no paga cuota");
    if (m.status === "inactive") throw httpError(409, "El socio está dado de baja: consultá en secretaría");
    const amount = Math.round(Number(m.monthly_fee) * months * 100) / 100;
    if (!(amount > 0)) throw httpError(400, "La categoría no tiene cuota configurada");
    const description = `Cuota ${m.short_name} · ${months} ${months === 1 ? "mes" : "meses"} · ${m.last_name}, ${m.first_name}`;
    const res = await this.createCheckout({ tenantId, slug, kind: "member_fee", memberId, months, amount, description });
    return { ...res, amount };
  }

  /** Reserva online: aparta el turno y genera el cobro de la seña. */
  async bookingCheckout({ tenantId, slug, facilityId, date, start, end, clientName, clientPhone, partySize = 1 }) {
    await this.assertEnabled();
    const day = await scheduleRepository.getDayAvailability(tenantId, date, { facilityId, publicOnly: true });
    const facility = day[0];
    if (!facility || !facility.hasHours) throw httpError(404, "Ese espacio no toma reservas online");
    if (!(facility.depositAmount > 0)) {
      throw httpError(409, "Este espacio no cobra seña online: reservá por WhatsApp");
    }
    const slot = facility.slots.find((s) => s.start === start.slice(0, 5) && s.end === end.slice(0, 5));
    if (!slot || !slot.available) throw httpError(409, "Ese horario ya no está disponible");
    const people = facility.capacity > 1 ? partySize : 1;
    if (facility.capacity > 1 && slot.remaining < people) {
      throw httpError(409, `Quedan ${slot.remaining} lugares en ese horario`);
    }

    const conn = await pool.getConnection();
    let reservationId;
    const price = facility.price * people;
    const deposit = Math.min(facility.depositAmount * (facility.capacity > 1 ? people : 1), price || Infinity);
    try {
      await conn.beginTransaction();
      const [fac] = await conn.query(
        "SELECT id, capacity FROM facilities WHERE id = ? AND tenant_id = ? FOR UPDATE",
        [facilityId, tenantId],
      );
      const free = await scheduleRepository.assertRoom(conn, tenantId, fac[0], date, `${start}:00`.slice(0, 8), `${end}:00`.slice(0, 8), people);
      if (!free) throw httpError(409, "Ese horario se acaba de ocupar");
      const [ins] = await conn.query(
        `INSERT INTO reservations
          (tenant_id, facility_id, client_name, client_phone, reservation_date, start_time, end_time,
           reservation_type, final_price, deposit_paid, payment_status, status, party_size, hold_expires_at, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'casual', ?, 0, 'pending', 'pending_payment', ?,
                 DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? MINUTE), 'Reserva online')`,
        [tenantId, facilityId, clientName, clientPhone, date, start, end, price, people, HOLD_MINUTES],
      );
      reservationId = ins.insertId;
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    const description = `Seña ${facility.disciplineName} · ${facility.name} · ${date.split("-").reverse().join("/")} ${displayTime(start)} h`;
    try {
      const res = await this.createCheckout({
        tenantId,
        slug,
        kind: "reservation_deposit",
        reservationId,
        amount: deposit,
        description,
        holdMinutes: HOLD_MINUTES,
      });
      return { ...res, amount: deposit, holdMinutes: HOLD_MINUTES };
    } catch (err) {
      await pool.query("UPDATE reservations SET status = 'cancelled' WHERE id = ?", [reservationId]);
      throw err;
    }
  }

  // ── Confirmación de pagos ─────────────────────────────────────────────
  /** Verifica la firma de la notificación (si hay secreto configurado). */
  verifySignature({ xSignature, xRequestId, dataId }) {
    const secret = platform().webhookSecret;
    if (!secret) return true; // sin secreto: igual se verifica consultando el pago
    if (!xSignature) return false;
    const parts = Object.fromEntries(
      String(xSignature)
        .split(",")
        .map((p) => p.split("=").map((x) => x.trim())),
    );
    if (!parts.ts || !parts.v1) return false;
    let manifest = "";
    if (dataId) manifest += `id:${String(dataId).toLowerCase()};`;
    if (xRequestId) manifest += `request-id:${xRequestId};`;
    manifest += `ts:${parts.ts};`;
    const expected = crypto.createHmac("sha256", secret).update(manifest).digest("hex");
    const a = Buffer.from(expected);
    const b = Buffer.from(String(parts.v1));
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  async handleNotification({ tenantId, paymentId }) {
    const token = await this.getAccessToken(tenantId);
    const payment = await mp.getPayment(token, paymentId);
    return this.processPayment(tenantId, payment);
  }

  /** Busca el pago de una referencia en Mercado Pago (vuelta del checkout). */
  async syncReference(tenantId, reference, paymentId = null) {
    const token = await this.getAccessToken(tenantId);
    if (paymentId) {
      const payment = await mp.getPayment(token, paymentId);
      if (payment.external_reference === reference) return this.processPayment(tenantId, payment);
    }
    const found = await mp.searchPayments(token, reference);
    const results = found.results || [];
    const best = results.find((p) => p.status === "approved") || results[0];
    if (best) return this.processPayment(tenantId, best);
    return null;
  }

  /**
   * Aplica un pago consultado a Mercado Pago (nunca confía en el cuerpo de la
   * notificación). Idempotente: un pago ya aplicado no se vuelve a aplicar.
   */
  async processPayment(tenantId, payment) {
    const reference = payment?.external_reference;
    if (!reference) return null;
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [ops] = await conn.query(
        "SELECT * FROM online_payments WHERE reference = ? AND tenant_id = ? FOR UPDATE",
        [reference, tenantId],
      );
      const op = ops[0];
      if (!op) {
        await conn.rollback();
        return null;
      }
      if (op.applied_at) {
        await conn.commit();
        return { reference, status: op.status, applied: true };
      }

      const status = payment.status;
      if (status === "approved") {
        const paid = Number(payment.transaction_amount);
        const amountOk = paid + 0.009 >= Number(op.amount) && (payment.currency_id || "ARS") === "ARS";
        if (!amountOk) {
          await conn.query(
            "UPDATE online_payments SET status = 'approved', mp_payment_id = ?, notes = ? WHERE id = ?",
            [String(payment.id), `Importe recibido (${paid}) distinto al esperado: revisar`, op.id],
          );
          await conn.commit();
          return { reference, status: "approved", applied: false };
        }

        let notes = null;
        if (op.kind === "member_fee") {
          await memberRepository.applyPayment(conn, {
            tenantId,
            memberId: op.member_id,
            userId: null,
            amount: paid,
            monthsCovered: op.months,
            paymentMethod: "mercadopago",
            externalReference: String(payment.id),
            allowInactive: true,
          });
        } else if (op.kind === "reservation_deposit") {
          const [resv] = await conn.query(
            "SELECT * FROM reservations WHERE id = ? AND tenant_id = ? FOR UPDATE",
            [op.reservation_id, tenantId],
          );
          const r = resv[0];
          const [fac] = r
            ? await conn.query("SELECT id, capacity FROM facilities WHERE id = ?", [r.facility_id])
            : [[]];
          const stillFree =
            r &&
            r.status !== "cancelled" &&
            (await scheduleRepository.assertRoom(
              conn,
              tenantId,
              fac[0],
              r.reservation_date,
              r.start_time,
              r.end_time,
              r.party_size || 1,
              r.id,
            ));
          if (stillFree) {
            await conn.query(
              `UPDATE reservations SET status = 'confirmed', hold_expires_at = NULL, deposit_paid = ?,
                 payment_status = IF(? >= final_price, 'paid', 'partial')
               WHERE id = ?`,
              [paid, paid, r.id],
            );
          } else {
            notes = "El turno ya no estaba disponible cuando se acreditó la seña: hay que devolverla";
            if (r) await conn.query("UPDATE reservations SET status = 'cancelled' WHERE id = ?", [r.id]);
          }
        }
        await conn.query(
          "UPDATE online_payments SET status = 'approved', mp_payment_id = ?, applied_at = UTC_TIMESTAMP(), notes = ? WHERE id = ?",
          [String(payment.id), notes, op.id],
        );
        await conn.commit();
        return { reference, status: "approved", applied: true, notes };
      }

      if (["rejected", "cancelled", "refunded", "charged_back"].includes(status)) {
        await conn.query(
          "UPDATE online_payments SET status = ?, mp_payment_id = ? WHERE id = ?",
          [status === "rejected" ? "rejected" : "cancelled", String(payment.id), op.id],
        );
        // Seña rechazada: se libera el turno apartado
        if (op.kind === "reservation_deposit" && op.reservation_id) {
          await conn.query(
            "UPDATE reservations SET status = 'cancelled' WHERE id = ? AND status = 'pending_payment'",
            [op.reservation_id],
          );
        }
        await conn.commit();
        return { reference, status: "rejected", applied: false };
      }

      // pending / in_process: se espera la próxima notificación
      await conn.commit();
      return { reference, status: "pending", applied: false };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  /** Estado para la página de "volviste de Mercado Pago". */
  async publicStatus(tenantId, reference, paymentId) {
    await this.assertEnabled();
    let [rows] = await pool.query(
      "SELECT * FROM online_payments WHERE reference = ? AND tenant_id = ?",
      [reference, tenantId],
    );
    if (!rows[0]) throw httpError(404, "Pago no encontrado");
    if (rows[0].status === "pending") {
      try {
        await this.syncReference(tenantId, reference, paymentId);
      } catch (err) {
        console.error("[mp] sync:", err.message);
      }
      [rows] = await pool.query("SELECT * FROM online_payments WHERE reference = ?", [reference]);
    }
    const op = rows[0];
    const out = {
      reference,
      kind: op.kind,
      status: op.status,
      amount: Number(op.amount),
      description: op.description,
      notes: op.notes,
    };
    if (op.kind === "member_fee" && op.status === "approved") {
      const [m] = await pool.query("SELECT paid_until FROM members WHERE id = ?", [op.member_id]);
      out.paidUntil = m[0]?.paid_until || null;
    }
    if (op.kind === "reservation_deposit") {
      const [r] = await pool.query(
        "SELECT reservation_date, TIME_FORMAT(start_time, '%H:%i') AS start_time, status FROM reservations WHERE id = ?",
        [op.reservation_id],
      );
      out.reservation = r[0] || null;
    }
    return out;
  }

  async listRecent(tenantId, limit = 30) {
    await this.assertEnabled();
    const [rows] = await pool.query(
      `SELECT id, kind, status, amount, description, mp_payment_id, notes, created_at
       FROM online_payments WHERE tenant_id = ? ORDER BY id DESC LIMIT ?`,
      [tenantId, limit],
    );
    return rows;
  }
}

module.exports = new PaymentsService();
module.exports.platform = platform;
