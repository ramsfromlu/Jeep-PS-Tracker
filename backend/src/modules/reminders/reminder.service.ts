import { randomUUID } from 'node:crypto';
import { logger } from '../../lib/logger';
import { sendPushToUsers } from '../notifications/notification.service';
import * as reminderRepository from './reminder.repository';
import type { ReminderUpdateInput } from './reminder.schemas';

interface ReminderView {
  enabled: boolean;
  timeLocal: string;
  daysOfWeek: number[];
}

const DEFAULT_REMINDER: ReminderView = {
  enabled: false,
  timeLocal: '07:00',
  daysOfWeek: [1, 2, 3, 4, 5],
};

export async function getReminder(userId: string): Promise<ReminderView> {
  const row = await reminderRepository.findReminderPreference(userId);
  if (!row) return DEFAULT_REMINDER;
  return {
    enabled: row.enabled,
    timeLocal: row.timeLocal,
    daysOfWeek: row.daysOfWeek
      .split(',')
      .map((value) => Number(value))
      .filter((value) => Number.isInteger(value)),
  };
}

export async function updateReminder(userId: string, input: ReminderUpdateInput): Promise<ReminderView> {
  const days = [...new Set(input.daysOfWeek)].sort((a, b) => a - b);
  await reminderRepository.upsertReminderPreference({
    id: randomUUID(),
    userId,
    enabled: input.enabled,
    timeLocal: input.timeLocal,
    daysOfWeek: days.join(','),
  });
  logger.info({ userId, enabled: input.enabled, timeLocal: input.timeLocal }, 'Reminder updated');
  return { enabled: input.enabled, timeLocal: input.timeLocal, daysOfWeek: days };
}

/** Asia/Manila is UTC+8 with no daylight saving. */
export function manilaParts(date: Date): { day: string; weekday: number; time: string } {
  const shifted = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  const day = shifted.toISOString().slice(0, 10);
  const time = shifted.toISOString().slice(11, 16);
  const jsDay = shifted.getUTCDay();
  const weekday = jsDay === 0 ? 7 : jsDay;
  return { day, weekday, time };
}

export async function runReminderJob(now = new Date()): Promise<number> {
  const { day, weekday, time } = manilaParts(now);
  const prefs = await reminderRepository.listEnabledReminderPreferences();
  let sent = 0;

  for (const pref of prefs) {
    if (pref.lastSentOn === day) continue;
    const days = pref.daysOfWeek.split(',').map((value) => Number(value));
    if (!days.includes(weekday)) continue;
    if (pref.timeLocal > time) continue;

    try {
      await sendPushToUsers([pref.userId], {
        type: 'daily_reminder',
        title: 'Time to plan your ride',
        body: 'Check today’s jeepney routes and leave a little earlier to avoid the rush.',
        data: { screen: 'home' },
      });
      await reminderRepository.markReminderSent(pref.id, day);
      sent += 1;
    } catch (error) {
      logger.error({ err: error, userId: pref.userId }, 'Daily reminder failed');
    }
  }

  return sent;
}
