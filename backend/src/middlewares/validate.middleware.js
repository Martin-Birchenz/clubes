/**
 * Valida y normaliza req.body (por defecto) o req.query con un schema de Zod.
 * En Express 5 req.query es de solo lectura: el resultado queda en req.validatedQuery.
 */
const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    try {
      if (source === "query") {
        req.validatedQuery = schema.parse(req.query);
      } else {
        req.body = schema.parse(req.body ?? {});
      }
      next();
    } catch (error) {
      next(error);
    }
  };

module.exports = { validate };
