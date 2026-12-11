const { z } = require("zod");

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (YYYY-MM-DD)");
const money = z.coerce
  .number({ message: "Importe inválido" })
  .finite()
  .nonnegative("El importe no puede ser negativo")
  .max(999_999_999, "Importe fuera de rango");
const positiveMoney = money.refine((v) => v > 0, "El importe debe ser mayor a 0");
const paymentMethod = z.enum(
  ["efectivo", "transferencia", "mercadopago", "debito"],
  { message: "Medio de pago inválido" },
);
const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    // undefined = "no tocar" (actualización parcial); "" o null = vaciar
    .transform((v) => (v === undefined ? undefined : v || null));

// ── Socios ──────────────────────────────────────────────────────────────
const recordPaymentSchema = z.object({
  amount: money,
  monthsCovered: z.coerce
    .number()
    .int("Los meses deben ser un número entero")
    .min(1, "Mínimo 1 mes")
    .max(36, "Máximo 36 meses por cobro"),
  paymentMethod: paymentMethod.default("efectivo"),
});

const memberBase = {
  firstName: z.string().trim().min(2, "Nombre muy corto").max(100),
  lastName: z.string().trim().min(2, "Apellido muy corto").max(100),
  dni: z
    .union([z.string(), z.number()])
    .transform((v) => String(v).replace(/\D/g, ""))
    .refine((v) => v.length >= 6 && v.length <= 12, "DNI inválido"),
  categoryId: z.coerce.number().int().positive("Elegí una categoría"),
  memberNumber: optionalText(30),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Email inválido")
    .max(150)
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  phone: optionalText(40),
  cuit: optionalText(20),
  status: z.enum(["active", "debtor", "suspended", "inactive"]).optional(),
  paidUntil: dateOnly.optional().nullable().or(z.literal("").transform(() => null)),
};

const createMemberSchema = z.object(memberBase);
const updateMemberSchema = z
  .object(memberBase)
  .partial()
  .refine((o) => Object.keys(o).length > 0, "No hay cambios para guardar");

// ── Turnos ──────────────────────────────────────────────────────────────
const updateReservationSchema = z
  .object({
    status: z.enum(["confirmed", "cancelled", "completed"]).optional(),
    paymentStatus: z.enum(["pending", "partial", "paid"]).optional(),
  })
  .refine((o) => o.status || o.paymentStatus, "No hay cambios para guardar");

// ── Cantina / POS ──────────────────────────────────────────────────────
const openRegisterSchema = z.object({ openingAmount: money.default(0) });
const closeRegisterSchema = z.object({ declaredCash: money });

const createProductSchema = z.object({
  name: z.string().trim().min(2, "Nombre muy corto").max(120),
  skuOrSize: optionalText(40),
  price: positiveMoney,
  memberPrice: money.optional().nullable(),
  stock: z.coerce.number().int().min(0, "El stock no puede ser negativo").default(0),
});

const createSaleSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.coerce.number().int().positive(),
        quantity: z.coerce
          .number()
          .int("Cantidad inválida")
          .min(1, "La cantidad mínima es 1")
          .max(1000),
      }),
    )
    .min(1, "El ticket está vacío")
    .max(100),
  paymentMethod,
});

const createExpenseSchema = z.object({
  registerId: z.coerce.number().int().positive().optional().nullable(),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().min(2).max(255),
  amount: positiveMoney,
});

// ── Sitio institucional ────────────────────────────────────────────────
const url = z
  .string()
  .trim()
  .url("URL inválida")
  .max(255)
  .refine((v) => /^https:\/\//i.test(v), "La URL debe empezar con https://");
const optionalUrl = url.optional().nullable().or(z.literal("").transform(() => null));
const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Color inválido (#RRGGBB)");

// Actualización parcial: sólo se tocan las claves presentes en el body.
// Enviar "" o null en un campo de texto lo vacía a propósito.
const siteContentSchema = z
  .object({
    logoUrl: optionalUrl,
    heroBannerUrl: optionalUrl,
    heroSubtitle: optionalText(255),
    foundedYear: z.coerce
      .number()
      .int()
      .min(1800)
      .max(2100)
      .optional()
      .nullable()
      .or(z.literal("").transform(() => null)),
    historyTitle: optionalText(150),
    historyText: optionalText(10_000),
    historyImageUrl: optionalUrl,
    address: optionalText(200),
    bankAlias: optionalText(100),
    bankCbu: optionalText(50),
    bankHolderName: optionalText(150),
    whatsappSecretary: optionalText(40),
    instagramUrl: optionalUrl,
    facebookUrl: optionalUrl,
    primaryColor: hexColor.optional(),
    secondaryColor: hexColor.optional(),
    headerPattern: z.enum(["futbol", "padel", "basquet", "pileta", "liso"]).optional(),
  })
  .strict();

const createFaqSchema = z.object({
  question: z.string().trim().min(3, "Pregunta muy corta").max(255),
  answer: z.string().trim().min(2, "Respuesta muy corta").max(5000),
});

const disciplineCmsSchema = z.object({
  description: optionalText(5000),
  imageUrl: optionalUrl,
  scheduleInfo: optionalText(150),
});

// ── SuperAdmin ─────────────────────────────────────────────────────────
const updateTenantStatusSchema = z.object({
  subscriptionStatus: z.enum(["trial", "active", "past_due", "suspended"]),
  nextBillingDate: dateOnly.optional().nullable(),
});

/** Quita las claves undefined (no enviadas) de un objeto validado. */
const definedOnly = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

module.exports = {
  definedOnly,
  recordPaymentSchema,
  createMemberSchema,
  updateMemberSchema,
  updateReservationSchema,
  openRegisterSchema,
  closeRegisterSchema,
  createProductSchema,
  createSaleSchema,
  createExpenseSchema,
  siteContentSchema,
  createFaqSchema,
  disciplineCmsSchema,
  updateTenantStatusSchema,
};
