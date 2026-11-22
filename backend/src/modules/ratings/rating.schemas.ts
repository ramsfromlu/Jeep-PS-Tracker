import { z } from 'zod';

export const ratingCreateSchema = z.object({
  driverId: z.string().uuid(),
  tripId: z.string().uuid().optional(),
  rating: z.enum(['up', 'down']),
  comment: z.string().trim().max(280).optional(),
});

export const crowdReportSchema = z.object({
  jeepneyId: z.string().uuid(),
  level: z.enum(['low', 'medium', 'high']),
});

export type RatingCreateInput = z.infer<typeof ratingCreateSchema>;
export type CrowdReportInput = z.infer<typeof crowdReportSchema>;
