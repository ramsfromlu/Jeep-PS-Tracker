import { and, desc, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/mysql-core';
import { db } from '../../db/client';
import { drivers, jeepneys, reports, users } from '../../db/schema';

const driverUser = alias(users, 'report_driver_user');

export async function insertReport(values: typeof reports.$inferInsert) {
  await db.insert(reports).values(values);
  const [row] = await db.select().from(reports).where(eq(reports.id, values.id)).limit(1);
  return row ?? null;
}

export async function listReports(filter: {
  reporterId?: string;
  status?: 'open' | 'reviewing' | 'resolved';
}) {
  const conditions = [];
  if (filter.reporterId) conditions.push(eq(reports.reporterId, filter.reporterId));
  if (filter.status) conditions.push(eq(reports.status, filter.status));

  const rows = await db
    .select({
      report: reports,
      reporterName: users.displayName,
      driverName: driverUser.displayName,
      plateNo: jeepneys.plateNo,
    })
    .from(reports)
    .innerJoin(users, eq(reports.reporterId, users.id))
    .leftJoin(drivers, eq(reports.driverId, drivers.id))
    .leftJoin(driverUser, eq(drivers.userId, driverUser.id))
    .leftJoin(jeepneys, eq(reports.jeepneyId, jeepneys.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(reports.createdAt));

  return rows.map((row) => ({
    ...row.report,
    reporterName: row.reporterName,
    driverName: row.driverName,
    plateNo: row.plateNo,
  }));
}

export async function findReport(reportId: string) {
  const [row] = await db.select().from(reports).where(eq(reports.id, reportId)).limit(1);
  return row ?? null;
}

export async function updateReport(
  reportId: string,
  patch: Partial<typeof reports.$inferInsert>,
) {
  await db.update(reports).set(patch).where(eq(reports.id, reportId));
  return findReport(reportId);
}
