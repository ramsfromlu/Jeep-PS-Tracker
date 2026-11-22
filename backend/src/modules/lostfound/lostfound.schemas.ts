import { z } from 'zod';

export const lostFoundCreateSchema = z.object({
  description: z.string().trim().min(10).max(1000),
  routeId: z.string().uuid().optional(),
  jeepneyId: z.string().uuid().optional(),
});

export const lostFoundUpdateSchema = z.object({
  status: z.enum(['open', 'claimed', 'closed']).optional(),
  response: z.string().trim().max(1000).nullable().optional(),
});

export const lostFoundQuerySchema = z.object({
  status: z.enum(['open', 'claimed', 'closed', 'all']).optional(),
});

export const lostFoundIdParamSchema = z.object({ id: z.string().uuid() });

export type LostFoundCreateInput = z.infer<typeof lostFoundCreateSchema>;
export type LostFoundUpdateInput = z.infer<typeof lostFoundUpdateSchema>;
