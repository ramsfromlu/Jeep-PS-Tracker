import { lt } from 'drizzle-orm';
import { db } from '../db/client';
import { notifications, refreshTokens } from '../db/schema';
import { env } from '../config/env';
import { logger } from '../lib/logger';
import { cleanupHistory } from '../modules/locations/location.service';

export async function runRetentionCleanup(): Promise<void> {
  const now = new Date();

  const expiredTokens = await db.delete(refreshTokens).where(lt(refreshTokens.expiresAt, now));
  void expiredTokens;

  const notificationCutoff = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
  const oldNotifications = await db
    .delete(notifications)
    .where(lt(notifications.createdAt, notificationCutoff));
  void oldNotifications;

  await cleanupHistory(env.LOCATION_HISTORY_RETENTION_DAYS);
  logger.info('Retention cleanup finished');
}
