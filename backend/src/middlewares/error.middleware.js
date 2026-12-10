const { ZodError } = require("zod");

const errorHandler = (err, req, res, next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Datos de entrada inválidos",
      errors: err.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      success: false,
      message: "Ya existe un registro con esos datos únicos en este club",
    });
  }

  if (err.code === "LIMIT_FILE_SIZE") {
    return res
      .status(413)
      .json({ success: false, message: "El archivo supera el tamaño máximo (5 MB)" });
  }

  if (err.type === "entity.too.large") {
    return res
      .status(413)
      .json({ success: false, message: "La solicitud es demasiado grande" });
  }

  if (err.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ success: false, message: "JSON mal formado" });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500 && process.env.NODE_ENV === "production"
      ? "Error interno del servidor"
      : err.message || "Error interno del servidor";

  if (statusCode === 500) {
    console.error("[Server Error]:", err);
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = { errorHandler };
