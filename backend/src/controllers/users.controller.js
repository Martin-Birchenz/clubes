const usersRepository = require("../repositories/users.repository.js");

class UsersController {
  async roles(req, res, next) {
    try {
      return res.json({ success: true, data: await usersRepository.listRoles(req.tenantId) });
    } catch (e) {
      next(e);
    }
  }

  async list(req, res, next) {
    try {
      return res.json({ success: true, data: await usersRepository.list(req.tenantId) });
    } catch (e) {
      next(e);
    }
  }

  async create(req, res, next) {
    try {
      const user = await usersRepository.create(req.tenantId, req.body);
      return res.status(201).json({ success: true, message: `Usuario ${user.email} creado`, data: user });
    } catch (e) {
      next(e);
    }
  }

  async update(req, res, next) {
    try {
      const user = await usersRepository.update(req.tenantId, Number(req.params.id), req.user.userId, req.body);
      return res.json({ success: true, message: "Usuario actualizado", data: user });
    } catch (e) {
      next(e);
    }
  }

  async resetPassword(req, res, next) {
    try {
      await usersRepository.resetPassword(req.tenantId, Number(req.params.id), req.body.password);
      return res.json({ success: true, message: "Contraseña cambiada. Se cerraron las sesiones abiertas de ese usuario." });
    } catch (e) {
      next(e);
    }
  }

  async changeOwnPassword(req, res, next) {
    try {
      await usersRepository.changeOwnPassword(req.user.userId, req.body.currentPassword, req.body.newPassword);
      return res.json({ success: true, message: "Tu contraseña se cambió. Volvé a ingresar con la nueva." });
    } catch (e) {
      next(e);
    }
  }
}

module.exports = new UsersController();
