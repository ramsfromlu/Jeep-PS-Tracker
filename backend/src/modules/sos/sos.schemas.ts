import { z } from 'zod';

export const sosIdParamSchema = z.object({ sosId: z.string().uuid() });

export const sosCreateSchema = z.object({
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  message: z.string().trim().max(500).optional(),
});

export type SosCreateInput = z.infer<typeof sosCreateSchema>;
