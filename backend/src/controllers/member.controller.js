const memberRepository = require("../repositories/member.repository.js");
const memberImportService = require("../services/memberImport.service.js");
const memberCardService = require("../services/memberCard.service.js");

const STATUSES = ["active", "debtor", "suspended", "inactive"];

class MemberController {
  async list(req, res, next) {
    try {
      const search = String(req.query.search || "").trim().slice(0, 80);
      const status = STATUSES.includes(req.query.status) ? req.query.status : "";
      const members = await memberRepository.findAllByTenant(
        req.tenantId,
        search,
        status,
      );
      return res.status(200).json({ success: true, data: members });
    } catch (error) {
      next(error);
    }
  }

  async getOne(req, res, next) {
    try {
      const memberId = Number(req.params.id);
      const member = await memberRepository.findById(req.tenantId, memberId);
      if (!member) {
        return res
          .status(404)
          .json({ success: false, message: "Socio no encontrado en este club" });
      }
      const payments = await memberRepository.getPayments(req.tenantId, memberId);
      return res.status(200).json({ success: true, data: { ...member, payments } });
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const member = await memberRepository.create(req.tenantId, req.body);
      return res
        .status(201)
        .json({ success: true, message: "Socio dado de alta", data: member });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const member = await memberRepository.update(
        req.tenantId,
        Number(req.params.id),
        req.body,
      );
      return res
        .status(200)
        .json({ success: true, message: "Datos del socio actualizados", data: member });
    } catch (error) {
      next(error);
    }
  }

  async regenerateQr(req, res, next) {
    try {
      const qrToken = await memberRepository.regenerateQr(
        req.tenantId,
        Number(req.params.id),
      );
      return res.status(200).json({
        success: true,
        message: "Se generó un carnet QR nuevo. El anterior dejó de funcionar.",
        data: { qrToken },
      });
    } catch (error) {
      next(error);
    }
  }

  /** Genera el código de 6 números para ver el carnet en la web (se muestra una sola vez). */
  async cardCode(req, res, next) {
    try {
      const code = await memberCardService.generateCode(req.tenantId, Number(req.params.id));
      return res.status(201).json({
        success: true,
        message: "Código generado. El anterior dejó de funcionar.",
        data: { code },
      });
    } catch (error) {
      next(error);
    }
  }

  async listCategories(req, res, next) {
    try {
      const categories = await memberRepository.getCategoriesByTenant(
        req.tenantId,
      );
      return res.status(200).json({ success: true, data: categories });
    } catch (error) {
      next(error);
    }
  }

  async recordPayment(req, res, next) {
    try {
      const { amount, monthsCovered, paymentMethod } = req.body; // validado por Zod
      const result = await memberRepository.registerPaymentAcid({
        tenantId: req.tenantId,
        memberId: Number(req.params.id),
        userId: req.user.userId,
        amount,
        monthsCovered,
        paymentMethod,
      });

      return res.status(201).json({
        success: true,
        message: "Cobro registrado y cuota actualizada",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async importExcel(req, res, next) {
    try {
      if (!req.file || !req.file.buffer) {
        return res.status(400).json({
          success: false,
          message: "Debés adjuntar un archivo .xlsx o .csv",
        });
      }

      const report = await memberImportService.importFromBuffer(
        req.tenantId,
        req.file.buffer,
      );

      return res.status(200).json({
        success: true,
        message: `Importación finalizada: ${report.imported} nuevos, ${report.updated} actualizados, ${report.failed} con errores`,
        data: report,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new MemberController();
