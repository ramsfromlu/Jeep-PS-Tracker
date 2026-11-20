import { z } from 'zod';

export const jeepneyIdParamSchema = z.object({ jeepneyId: z.string().uuid() });

export const jeepneyCreateSchema = z.object({
  plateNo: z.string().trim().min(3).max(32),
  bodyNo: z.string().trim().max(32).optional().nullable(),
  model: z.string().trim().max(80).optional().nullable(),
  capacity: z.number().int().min(1).max(80).optional(),
  routeId: z.string().uuid().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const jeepneyUpdateSchema = jeepneyCreateSchema.partial();

export const jeepneyAssignSchema = z.object({
  driverId: z.string().uuid().nullable(),
});

export type JeepneyCreateInput = z.infer<typeof jeepneyCreateSchema>;
export type JeepneyUpdateInput = z.infer<typeof jeepneyUpdateSchema>;
