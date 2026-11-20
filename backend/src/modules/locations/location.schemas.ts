import { z } from 'zod';

export const locationPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  speed: z.number().min(0).max(300).nullable().optional(),
  heading: z.number().min(0).max(360).nullable().optional(),
  accuracy: z.number().min(0).max(5000).nullable().optional(),
  recordedAt: z.coerce.date().optional(),
  jeepneyId: z.string().uuid().optional(),
});

export const locationBatchSchema = z.object({
  points: z.array(locationPointSchema).min(1).max(200),
});

export const liveQuerySchema = z.object({
  routeId: z.string().uuid().optional(),
});

export const nearestQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  routeId: z.string().uuid().optional(),
  stopId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(20).optional(),
});

export const historyQuerySchema = z.object({
  jeepneyId: z.string().uuid(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(1000).optional(),
});

export const routeLiveParamSchema = z.object({ routeId: z.string().uuid() });
export const routeLiveQuerySchema = z.object({ stopId: z.string().uuid().optional() });

export type LocationPointInput = z.infer<typeof locationPointSchema>;
export type LocationBatchInput = z.infer<typeof locationBatchSchema>;
