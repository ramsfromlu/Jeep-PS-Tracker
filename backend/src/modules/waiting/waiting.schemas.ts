import { z } from 'zod';

export const waitingRequestCreateSchema = z.object({
  routeId: z.string().uuid(),
  stopId: z.string().uuid(),
});

export const waitingRequestCancelSchema = z.object({
  id: z.string().uuid(),
});

export type WaitingRequestCreateInput = z.infer<typeof waitingRequestCreateSchema>;
