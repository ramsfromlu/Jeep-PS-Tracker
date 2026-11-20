import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(100)
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

export const registerSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(255),
    password: passwordSchema,
    displayName: z.string().trim().min(2).max(80),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9 -]{7,20}$/, 'Enter a valid phone number')
      .optional(),
    role: z.enum(['student', 'driver']),
    licenseNo: z.string().trim().min(3).max(64).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.role === 'driver' && !value.licenseNo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['licenseNo'],
        message: 'Driver licence number is required',
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(1).max(100),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(32).max(256),
});

export const updateMeSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 -]{7,20}$/)
    .nullable()
    .optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
