import { z } from 'zod';

export const favoriteIdParamSchema = z.object({ favoriteId: z.string().uuid() });

export const favoriteCreateSchema = z
  .object({
    routeId: z.string().uuid().optional(),
    jeepneyId: z.string().uuid().optional(),
  })
  .refine((value) => Boolean(value.routeId) !== Boolean(value.jeepneyId), {
    message: 'Provide exactly one of routeId or jeepneyId',
    path: ['routeId'],
  });

export type FavoriteCreateInput = z.infer<typeof favoriteCreateSchema>;
