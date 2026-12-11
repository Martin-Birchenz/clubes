const { z } = require("zod");

const createDisciplineSchema = z.object({
  name: z.string().min(2).max(80).trim(),
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/)
    .trim(),
  hasBookings: z.boolean().default(true),
  hasClasses: z.boolean().default(false),
});

const createFacilitySchema = z.object({
  disciplineId: z.number().int().positive(),
  name: z.string().min(2).max(120).trim(),
  pricingType: z.enum(["hourly", "event"]).default("hourly"),
  defaultPrice: z.number().nonnegative(),
  memberDiscountPercent: z.number().int().min(0).max(100).default(0),
});

const toHms = (t) => (t.length === 5 ? `${t}:00` : t);

const createReservationSchema = z
  .object({
  facilityId: z.number().int().positive(),
  memberId: z.number().int().positive().nullable().optional(),
  clientName: z.string().min(2).max(120).trim(),
  clientPhone: z.string().min(6).max(40).trim(),
  reservationDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (YYYY-MM-DD)"),
  startTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Hora inicio inválida"),
  endTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Hora fin inválida"),
  reservationType: z
    .enum(["casual", "fixed_weekly", "event"])
    .default("casual"),
  customPrice: z.number().nonnegative().optional(),
  paymentStatus: z.enum(["pending", "partial", "paid"]).default("pending"),
  partySize: z.coerce.number().int().min(1).max(500).default(1),
  notes: z.string().max(255).optional().nullable(),
  })
  .transform((o) => ({
    ...o,
    startTime: toHms(o.startTime),
    endTime: toHms(o.endTime),
  }))
  .refine((o) => o.endTime > o.startTime, {
    message: "La hora de fin debe ser posterior a la de inicio",
    path: ["endTime"],
  });

// ── Configuración de turnos por espacio ────────────────────────────────
const hhmm = z
  .string()
  .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Hora inválida (HH:MM)")
  .transform(toHms)
  .refine((t) => t <= "26:00:00", "Máximo 26:00 (02:00 del día siguiente)");

const facilityConfigSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  defaultPrice: z.coerce.number().nonnegative().max(99_999_999).optional(),
  memberDiscountPercent: z.coerce.number().int().min(0).max(100).optional(),
  slotMinutes: z.coerce.number().int().min(15).max(600),
  stepMinutes: z.coerce.number().int().min(5).max(600),
  depositAmount: z.coerce.number().nonnegative().max(99_999_999).default(0),
  capacity: z.coerce.number().int().min(1).max(500).default(1),
  isPublic: z.boolean().default(true),
  hours: z
    .array(
      z
        .object({
          weekday: z.coerce.number().int().min(0).max(6),
          open: hhmm,
          close: hhmm,
        })
        .refine((h) => h.close > h.open, {
          message: "El cierre debe ser posterior a la apertura",
          path: ["close"],
        }),
    )
    .max(50),
});

const createSeriesSchema = z
  .object({
    facilityId: z.coerce.number().int().positive(),
    memberId: z.coerce.number().int().positive().nullable().optional(),
    clientName: z.string().trim().min(2).max(120),
    clientPhone: z.string().trim().min(6).max(40),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
    startTime: hhmm,
    endTime: hhmm,
    weeks: z.coerce.number().int().min(2, "Mínimo 2 semanas").max(52, "Máximo 52 semanas"),
    customPrice: z.coerce.number().nonnegative().optional(),
    notes: z.string().max(255).optional().nullable(),
  })
  .refine((o) => o.endTime > o.startTime, {
    message: "La hora de fin debe ser posterior a la de inicio",
    path: ["endTime"],
  });

const cancelSeriesSchema = z.object({
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
});

module.exports = {
  facilityConfigSchema,
  createSeriesSchema,
  cancelSeriesSchema,
  createDisciplineSchema,
  createFacilitySchema,
  createReservationSchema,
};
