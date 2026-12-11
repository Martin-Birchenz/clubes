/**
 * Exige acceso a un módulo. Acepta un código o una lista (basta con uno).
 * superadmin y club_admin pasan siempre; un rol con modules: ["all"] también.
 */
const requireModule = (moduleCode) => {
  const required = Array.isArray(moduleCode) ? moduleCode : [moduleCode];
  return (req, res, next) => {
    if (!req.user) {
      return res
        .status(401)
        .json({ success: false, message: "No autenticado" });
    }

    // SuperAdmin y Administrador General del club tienen pase completo
    if (["superadmin", "club_admin"].includes(req.user.roleCode)) {
      return next();
    }

    const allowedModules = req.user.permissions?.modules || [];

    const ok =
      allowedModules.includes("all") ||
      required.some((code) => code !== "all" && allowedModules.includes(code));

    if (!ok) {
      return res.status(403).json({
        success: false,
        message: `Acceso denegado: no tenés permisos para el módulo '${required[0]}'`,
      });
    }

    next();
  };
};

const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.roleCode !== "superadmin") {
    return res.status(403).json({
      success: false,
      message:
        "Acceso restringido exclusivamente al administrador de la plataforma",
    });
  }
  next();
};

module.exports = { requireModule, requireSuperAdmin };
