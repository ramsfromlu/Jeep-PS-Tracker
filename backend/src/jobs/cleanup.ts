import { and, eq, lt, or } from 'drizzle-orm';
import { db } from '../db/client';
import {
  announcements,
  crowdReports,
  driverRatings,
  lostFound,
  notifications,
  refreshTokens,
  shareLinks,
  waitingRequests,
} from '../db/schema';
import { env } from '../config/env';
import { logger } from '../lib/logger';
import { cleanupHistory } from '../modules/locations/location.service';

const DAY_MS = 24 * 60 * 60 * 1000;

// Short-lived operational rows are removed aggressively; feedback and reports are kept
// long enough to be useful for analytics and dispute resolution.
const RETENTION_DAYS = {
  notifications: 60,
  waitingRequests: 7,
  shareLinks: 7,
  announcements: 30,
  crowdReports: 1,
  driverRatings: 180,
  closedLostFound: 90,
} as const;

function cutoff(days: number, now: Date): Date {
  return new Date(now.getTime() - days * DAY_MS);
}

export async function runRetentionCleanup(): Promise<void> {
  const now = new Date();

  const expiredTokens = await db.delete(refreshTokens).where(lt(refreshTokens.expiresAt, now));
  void expiredTokens;

  const oldNotifications = await db
    .delete(notifications)
    .where(lt(notifications.createdAt, cutoff(RETENTION_DAYS.notifications, now)));
  void oldNotifications;

  const oldWaitingRequests = await db
    .delete(waitingRequests)
    .where(lt(waitingRequests.createdAt, cutoff(RETENTION_DAYS.waitingRequests, now)));
  void oldWaitingRequests;

  // Expired links stop working immediately; revoked ones can be removed once both dates
  // are old enough that nobody needs the audit trail in the API.
  const shareCutoff = cutoff(RETENTION_DAYS.shareLinks, now);
  const oldShareLinks = await db
    .delete(shareLinks)
    .where(or(lt(shareLinks.expiresAt, shareCutoff), lt(shareLinks.revokedAt, shareCutoff)));
  void oldShareLinks;

  const oldAnnouncements = await db
    .delete(announcements)
    .where(
      and(
        eq(announcements.isActive, false),
        lt(announcements.endsAt, cutoff(RETENTION_DAYS.announcements, now)),
      ),
    );
  void oldAnnouncements;

  const oldCrowdReports = await db
    .delete(crowdReports)
    .where(lt(crowdReports.createdAt, cutoff(RETENTION_DAYS.crowdReports, now)));
  void oldCrowdReports;

  const oldRatings = await db
    .delete(driverRatings)
    .where(lt(driverRatings.createdAt, cutoff(RETENTION_DAYS.driverRatings, now)));
  void oldRatings;

  const oldLostFound = await db
    .delete(lostFound)
    .where(
      and(
        eq(lostFound.status, 'closed'),
        lt(lostFound.updatedAt, cutoff(RETENTION_DAYS.closedLostFound, now)),
      ),
    );
  void oldLostFound;

  await cleanupHistory(env.LOCATION_HISTORY_RETENTION_DAYS);
  logger.info('Retention cleanup finished');
}
