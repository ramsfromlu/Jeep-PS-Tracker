import { randomUUID } from 'node:crypto';
import { and, count, eq, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { crowdReports, driverRatings } from '../../db/schema';

export async function createRating(values: {
  driverId: string;
  studentId: string;
  tripId?: string;
  rating: 'up' | 'down';
  comment?: string;
}) {
  const id = randomUUID();
  await db.insert(driverRatings).values({
    id,
    driverId: values.driverId,
    studentId: values.studentId,
    tripId: values.tripId ?? null,
    rating: values.rating,
    comment: values.comment ?? null,
  });
  return id;
}

export async function getDriverRatingSummary(driverId: string) {
  const rows = await db
    .select({ rating: driverRatings.rating, total: count() })
    .from(driverRatings)
    .where(eq(driverRatings.driverId, driverId))
    .groupBy(driverRatings.rating);
  const up = Number(rows.find((r) => r.rating === 'up')?.total ?? 0);
  const down = Number(rows.find((r) => r.rating === 'down')?.total ?? 0);
  return { up, down, total: up + down, score: up + down > 0 ? Math.round((up / (up + down)) * 100) : null };
}

export async function createCrowdReport(values: {
  jeepneyId: string;
  reporterId: string;
  level: 'low' | 'medium' | 'high';
}) {
  const id = randomUUID();
  await db.insert(crowdReports).values({ id, ...values });
  return id;
}

export async function getCrowdLevel(jeepneyId: string) {
  const cutoff = new Date(Date.now() - 15 * 60 * 1000);
  const rows = await db
    .select({ level: crowdReports.level, total: count() })
    .from(crowdReports)
    .where(and(eq(crowdReports.jeepneyId, jeepneyId), sql`${crowdReports.createdAt} >= ${cutoff}`))
    .groupBy(crowdReports.level);
  if (rows.length === 0) return null;
  // Use the most reported level
  const sorted = rows.sort((a, b) => Number(b.total) - Number(a.total));
  return sorted[0]?.level ?? null;
}
