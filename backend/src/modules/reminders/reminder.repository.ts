import { and, eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { reminderPreferences } from '../../db/schema';

export async function findReminderPreference(userId: string) {
  const [row] = await db
    .select()
    .from(reminderPreferences)
    .where(eq(reminderPreferences.userId, userId))
    .limit(1);
  return row ?? null;
}

export async function upsertReminderPreference(values: {
  id: string;
  userId: string;
  enabled: boolean;
  timeLocal: string;
  daysOfWeek: string;
}) {
  await db
    .insert(reminderPreferences)
    .values(values)
    .onDuplicateKeyUpdate({
      set: {
        enabled: values.enabled,
        timeLocal: values.timeLocal,
        daysOfWeek: values.daysOfWeek,
        updatedAt: new Date(),
      },
    });
}

export async function listEnabledReminderPreferences() {
  return db
    .select()
    .from(reminderPreferences)
    .where(eq(reminderPreferences.enabled, true));
}

export async function markReminderSent(id: string, day: string) {
  await db
    .update(reminderPreferences)
    .set({ lastSentOn: day })
    .where(and(eq(reminderPreferences.id, id), eq(reminderPreferences.enabled, true)));
}
