import { z } from 'zod';

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export const reminderUpdateSchema = z.object({
  enabled: z.boolean(),
  timeLocal: z.string().regex(timePattern, 'Use HH:MM (24-hour)'),
  daysOfWeek: z.array(z.number().int().min(1).max(7)).min(1).max(7),
});

export type ReminderUpdateInput = z.infer<typeof reminderUpdateSchema>;
