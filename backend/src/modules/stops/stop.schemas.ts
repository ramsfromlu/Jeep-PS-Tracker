import { z } from 'zod';

export const stopIdParamSchema = z.object({ stopId: z.string().uuid() });

export const listStopsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  active: z.enum(['true', 'false']).optional(),
});

export const stopCreateSchema = z.object({
  name: z.string().trim().min(2).max(160),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  isActive: z.boolean().optional(),
});

export const stopUpdateSchema = stopCreateSchema.partial();

export type StopCreateInput = z.infer<typeof stopCreateSchema>;
export type StopUpdateInput = z.infer<typeof stopUpdateSchema>;
