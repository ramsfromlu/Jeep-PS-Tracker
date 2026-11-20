import { z } from 'zod';

export const notificationTokenSchema = z.object({
  token: z.string().min(10).max(255),
  platform: z.enum(['android', 'ios']),
});

export const notificationTokenDeleteSchema = z.object({
  token: z.string().min(10).max(255),
});
