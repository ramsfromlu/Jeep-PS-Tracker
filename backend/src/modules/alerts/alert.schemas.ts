import { z } from 'zod';

export const stopAlertIdParamSchema = z.object({ alertId: z.string().uuid() });
export const routeIdParamSchema = z.object({ routeId: z.string().uuid() });

export const stopAlertCreateSchema = z.object({
  routeId: z.string().uuid(),
  stopId: z.string().uuid(),
  radiusMeters: z.number().int().min(50).max(3000).optional(),
});

export const routeSubscriptionCreateSchema = z.object({
  routeId: z.string().uuid(),
  notifyOnDuty: z.boolean().optional(),
});

export type StopAlertCreateInput = z.infer<typeof stopAlertCreateSchema>;
export type RouteSubscriptionCreateInput = z.infer<typeof routeSubscriptionCreateSchema>;
