const posRepository = require("../repositories/pos.repository.js");

class PosController {
  async listPos(req, res, next) {
    try {
      const list = await posRepository.getPointsOfSale(req.tenantId);
      return res.status(200).json({ success: true, data: list });
    } catch (error) {
      next(error);
    }
  }

  async getStatus(req, res, next) {
    try {
      const posId = Number(req.params.posId);
      await posRepository.assertPos(req.tenantId, posId);
      const [register, products] = await Promise.all([
        posRepository.getOpenRegister(req.tenantId, posId),
        posRepository.getProducts(req.tenantId, posId),
      ]);

      const summary = register
        ? await posRepository.getRegisterSummary(req.tenantId, register.id)
        : null;

      return res.status(200).json({
        success: true,
        data: { register, products, summary },
      });
    } catch (error) {
      next(error);
    }
  }

  async openRegister(req, res, next) {
    try {
      const posId = Number(req.params.posId);
      const reg = await posRepository.openRegister({
        tenantId: req.tenantId,
        posId,
        userId: req.user.userId,
        openingAmount: req.body.openingAmount,
      });
      return res.status(201).json({ success: true, data: reg });
    } catch (error) {
      next(error);
    }
  }

  async closeRegister(req, res, next) {
    try {
      const registerId = Number(req.params.registerId);
      const { declaredCash } = req.body;
      const result = await posRepository.closeRegister({
        tenantId: req.tenantId,
        registerId,
        userId: req.user.userId,
        declaredCash,
      });
      return res
        .status(200)
        .json({ success: true, message: "Caja cerrada correctamente", data: result });
    } catch (error) {
      next(error);
    }
  }

  async createProduct(req, res, next) {
    try {
      const posId = Number(req.params.posId);
      const prod = await posRepository.createProduct(req.tenantId, {
        posId,
        ...req.body,
      });
      return res.status(201).json({ success: true, data: prod });
    } catch (error) {
      next(error);
    }
  }

  async createSale(req, res, next) {
    try {
      const posId = Number(req.params.posId);
      const { items, paymentMethod } = req.body;
      const result = await posRepository.recordSaleAcid({
        tenantId: req.tenantId,
        posId,
        userId: req.user.userId,
        items,
        paymentMethod,
      });
      return res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async createExpense(req, res, next) {
    try {
      const { registerId, category, description, amount } = req.body;
      await posRepository.recordExpenseAcid({
        tenantId: req.tenantId,
        registerId: registerId || null,
        userId: req.user.userId,
        category,
        description,
        amount,
      });
      return res
        .status(201)
        .json({ success: true, message: "Egreso registrado" });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new PosController();
