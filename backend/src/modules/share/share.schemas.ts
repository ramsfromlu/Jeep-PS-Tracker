import { z } from 'zod';

export const shareCreateSchema = z.object({
  jeepneyId: z.string().uuid().optional(),
  routeId: z.string().uuid().optional(),
  expiresInMinutes: z.number().int().min(5).max(120).default(30),
});

export type ShareCreateInput = z.infer<typeof shareCreateSchema>;
