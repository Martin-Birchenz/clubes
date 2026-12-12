const { z } = require("zod");

const password = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(100)
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "La contraseña debe tener letras y números");

const createUserSchema = z.object({
  fullName: z.string().trim().min(2, "Nombre muy corto").max(120),
  email: z.string().trim().toLowerCase().email("Email inválido").max(150),
  phone: z.string().trim().max(40).optional().nullable(),
  roleId: z.coerce.number().int().positive("Elegí un rol"),
  password,
});

const updateUserSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().max(40).optional().nullable(),
    roleId: z.coerce.number().int().positive().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((o) => Object.keys(o).length > 0, "No hay cambios para guardar");

const resetPasswordSchema = z.object({ password });

const changeOwnPasswordSchema = z.object({
  currentPassword: z.string().min(1, "Ingresá tu contraseña actual"),
  newPassword: password,
});

module.exports = { createUserSchema, updateUserSchema, resetPasswordSchema, changeOwnPasswordSchema };
