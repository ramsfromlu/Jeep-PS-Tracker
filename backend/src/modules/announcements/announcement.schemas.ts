import { z } from 'zod';

export const announcementCreateSchema = z.object({
  title: z.string().trim().min(2).max(160),
  message: z.string().trim().min(2).max(2000),
  severity: z.enum(['info', 'warning', 'urgent']).default('info'),
  routeId: z.string().uuid().nullable().optional(),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),
});

export const announcementUpdateSchema = announcementCreateSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const announcementIdParamSchema = z.object({ id: z.string().uuid() });

export type AnnouncementCreateInput = z.infer<typeof announcementCreateSchema>;
export type AnnouncementUpdateInput = z.infer<typeof announcementUpdateSchema>;
