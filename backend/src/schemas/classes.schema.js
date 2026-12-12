const { z } = require("zod");

const optText = (max) =>
  z.string().trim().max(max).optional().nullable().transform((v) => (v === undefined ? undefined : v || null));
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida");

const groupBase = {
  disciplineId: z.coerce.number().int().positive("Elegí una disciplina"),
  name: z.string().trim().min(2, "Nombre muy corto").max(100),
  coachName: optText(100),
  scheduleSummary: optText(150),
  monthlyFee: z.coerce.number().nonnegative().max(99_999_999).default(0),
  capacity: z.coerce.number().int().min(1).max(1000).optional().nullable(),
  ageRange: optText(60),
  isPublic: z.boolean().optional(),
};

const createGroupSchema = z.object(groupBase);
const updateGroupSchema = z
  .object({ ...groupBase, isActive: z.boolean() })
  .partial()
  .refine((o) => Object.keys(o).length > 0, "No hay cambios para guardar");

const studentBase = {
  fullName: z.string().trim().min(3, "Nombre muy corto").max(150),
  dni: z
    .union([z.string(), z.number()])
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? undefined : String(v || "").replace(/\D/g, "") || null)),
  birthDate: dateOnly.optional().nullable().or(z.literal("").transform(() => null)),
  guardianName: optText(150),
  phone: z.string().trim().min(6, "Celular inválido").max(40),
  medicalNotes: optText(255),
};

const createStudentSchema = z.object(studentBase);
const updateStudentSchema = z
  .object({
    ...studentBase,
    groupId: z.coerce.number().int().positive(),
    status: z.enum(["active", "inactive"]),
    paidUntil: dateOnly.optional().nullable(),
  })
  .partial()
  .refine((o) => Object.keys(o).length > 0, "No hay cambios para guardar");

const attendanceSchema = z.object({
  date: dateOnly,
  presentIds: z.array(z.coerce.number().int().positive()).max(1000),
});

const studentPaymentSchema = z.object({
  amount: z.coerce.number().nonnegative().max(99_999_999),
  monthsCovered: z.coerce.number().int().min(1).max(12),
  paymentMethod: z.enum(["efectivo", "transferencia", "mercadopago", "debito"]).default("efectivo"),
});

module.exports = {
  createGroupSchema,
  updateGroupSchema,
  createStudentSchema,
  updateStudentSchema,
  attendanceSchema,
  studentPaymentSchema,
};
