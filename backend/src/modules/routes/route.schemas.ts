import { z } from 'zod';

export const routeIdParamSchema = z.object({ routeId: z.string().uuid() });
export const stopIdParamSchema = z.object({ stopId: z.string().uuid() });

export const listRoutesQuerySchema = z.object({
  active: z.enum(['true', 'false']).optional(),
  includeInactiveStops: z.enum(['true', 'false']).optional(),
});

export const routeCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .regex(/^[A-Za-z0-9_-]+$/, 'Use letters, numbers, dash or underscore'),
  name: z.string().trim().min(3).max(160),
  description: z.string().trim().max(500).optional().nullable(),
  origin: z.string().trim().min(2).max(160),
  destination: z.string().trim().min(2).max(160),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
  isActive: z.boolean().optional(),
});

export const routeUpdateSchema = routeCreateSchema.partial();

export const routeStopsSchema = z.object({
  stops: z
    .array(
      z.object({
        stopId: z.string().uuid(),
        sequence: z.number().int().min(0).max(1000),
      }),
    )
    .max(100)
    .superRefine((items, ctx) => {
      const stopIds = new Set<string>();
      const sequences = new Set<number>();
      items.forEach((item, index) => {
        if (stopIds.has(item.stopId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index, 'stopId'],
            message: 'Duplicate stop',
          });
        }
        if (sequences.has(item.sequence)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index, 'sequence'],
            message: 'Duplicate sequence',
          });
        }
        stopIds.add(item.stopId);
        sequences.add(item.sequence);
      });
    }),
});

export type RouteCreateInput = z.infer<typeof routeCreateSchema>;
export type RouteUpdateInput = z.infer<typeof routeUpdateSchema>;
export type RouteStopsInput = z.infer<typeof routeStopsSchema>;
