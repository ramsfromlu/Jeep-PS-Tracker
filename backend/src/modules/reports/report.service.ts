import { randomUUID } from 'node:crypto';
import { notFound, badRequest } from '../../lib/errors';
import { emitToAdmins } from '../../realtime/emitter';
import { findDriverById } from '../drivers/driver.repository';
import { findJeepney } from '../jeepneys/jeepney.repository';
import { insertReport, listReports, updateReport } from './report.repository';
import type { ReportCreateInput, ReportUpdateInput } from './report.schemas';

export async function createReport(reporterId: string, input: ReportCreateInput) {
  if (input.driverId && !(await findDriverById(input.driverId))) {
    throw badRequest('Reported driver does not exist', 'INVALID_DRIVER');
  }
  if (input.jeepneyId && !(await findJeepney(input.jeepneyId))) {
    throw badRequest('Reported jeepney does not exist', 'INVALID_JEEPNEY');
  }

  const report = await insertReport({
    id: randomUUID(),
    reporterId,
    driverId: input.driverId ?? null,
    jeepneyId: input.jeepneyId ?? null,
    category: input.category,
    description: input.description,
  });

  emitToAdmins('report:new', {
    id: report!.id,
    category: report!.category,
    createdAt: report!.createdAt,
  });

  return report;
}

export async function getMyReports(reporterId: string) {
  return listReports({ reporterId });
}

export async function getAllReports(status?: 'open' | 'reviewing' | 'resolved') {
  return listReports({ status });
}

export async function setReportStatus(
  adminId: string,
  reportId: string,
  input: ReportUpdateInput,
) {
  const report = await updateReport(reportId, {
    status: input.status,
    adminNote: input.adminNote ?? null,
    resolvedAt: input.status === 'resolved' ? new Date() : null,
  });
  if (!report) throw notFound('Report not found', 'REPORT_NOT_FOUND');
  void adminId;
  return report;
}
