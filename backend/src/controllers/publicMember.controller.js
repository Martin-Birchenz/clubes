const publicMemberRepository = require("../repositories/publicMember.repository.js");
const memberCardService = require("../services/memberCard.service.js");

const cleanDni = (v) => String(v || "").replace(/\D/g, "");
const NOT_FOUND = "No encontramos ningún socio registrado con ese DNI en este club";

class PublicMemberController {
  /**
   * Consulta por DNI: estado de cuota y medios de pago. Con la migración 005
   * el QR (credencial de ingreso) NO se entrega: hace falta el código del socio.
   */
  async lookupByDni(req, res, next) {
    try {
      const dni = cleanDni(req.params.dni);
      if (dni.length < 6 || dni.length > 12) {
        return res.status(400).json({ success: false, message: "Ingresá un DNI válido (sin puntos ni espacios)" });
      }
      const member = await publicMemberRepository.findByTenantAndDni(req.tenantId, dni);
      if (!member) return res.status(404).json({ success: false, message: NOT_FOUND });

      const protectedCard = await memberCardService.isEnabled();
      if (protectedCard) delete member.qr_token;
      return res.status(200).json({ success: true, data: { ...member, cardProtected: protectedCard } });
    } catch (error) {
      next(error);
    }
  }

  /** DNI + código de 6 números → carnet con QR y token para recordar el celular. */
  async unlockCard(req, res, next) {
    try {
      const dni = cleanDni(req.params.dni);
      const code = String(req.body?.code || "").replace(/\D/g, "");
      if (dni.length < 6 || code.length !== 6) {
        return res.status(400).json({ success: false, message: "Ingresá tu DNI y el código de 6 números" });
      }
      const { memberId, qrToken, cardToken } = await memberCardService.unlock(req.tenantId, dni, code);
      const member = await publicMemberRepository.findById(req.tenantId, memberId);
      return res.json({ success: true, data: { member: { ...member, qr_token: qrToken, cardProtected: true }, cardToken } });
    } catch (error) {
      next(error);
    }
  }

  /** Celular recordado: vuelve a mostrar el carnet sin pedir el código. */
  async myCard(req, res, next) {
    try {
      const memberId = await memberCardService.verifyToken(req.tenantId, req.body?.cardToken);
      const member = await publicMemberRepository.findById(req.tenantId, memberId);
      if (!member) return res.status(404).json({ success: false, message: NOT_FOUND });
      return res.json({ success: true, data: { member: { ...member, cardProtected: true } } });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new PublicMemberController();
