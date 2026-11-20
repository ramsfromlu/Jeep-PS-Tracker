import { z } from 'zod';

export const reportIdParamSchema = z.object({ reportId: z.string().uuid() });

export const reportCreateSchema = z.object({
  driverId: z.string().uuid().optional(),
  jeepneyId: z.string().uuid().optional(),
  category: z.enum(['driver_behavior', 'overcharging', 'no_show', 'app_issue', 'other']),
  description: z.string().trim().min(10).max(2000),
});

export const reportListQuerySchema = z.object({
  status: z.enum(['open', 'reviewing', 'resolved']).optional(),
});

export const reportUpdateSchema = z.object({
  status: z.enum(['open', 'reviewing', 'resolved']),
  adminNote: z.string().trim().max(2000).optional(),
});

export type ReportCreateInput = z.infer<typeof reportCreateSchema>;
export type ReportUpdateInput = z.infer<typeof reportUpdateSchema>;
