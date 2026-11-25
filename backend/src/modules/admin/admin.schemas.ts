import { z } from 'zod';

export const adminDriverIdParamSchema = z.object({ driverId: z.string().uuid() });

export const adminDriversQuerySchema = z.object({
  approval: z.enum(['pending', 'approved', 'all']).optional(),
});

export const adminApproveSchema = z.object({
  jeepneyId: z.string().uuid().optional(),
});

export const adminDriverPatchSchema = z.object({
  isApproved: z.boolean().optional(),
  jeepneyId: z.string().uuid().nullable().optional(),
  forceOffline: z.boolean().optional(),
});

export const adminUsersQuerySchema = z.object({
  role: z.enum(['student', 'driver', 'admin']).optional(),
});

export const adminTripsQuerySchema = z.object({
  routeId: z.string().uuid().optional(),
  status: z.enum(['active', 'completed']).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

export const adminOverviewQuerySchema = z.object({
  period: z.enum(['today', 'week', 'month', 'year']).optional(),
});

export const cleanupQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(3650).optional(),
});

export type AdminApproveInput = z.infer<typeof adminApproveSchema>;
export type AdminDriverPatchInput = z.infer<typeof adminDriverPatchSchema>;
export type AdminOverviewInput = z.infer<typeof adminOverviewQuerySchema>;
