import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import * as reportService from './report.service';
import type { ReportCreateInput, ReportUpdateInput } from './report.schemas';

export async function create(req: Request, res: Response): Promise<void> {
  sendData(res, await reportService.createReport(req.auth!.userId, req.body as ReportCreateInput), 201);
}

export async function mine(req: Request, res: Response): Promise<void> {
  sendData(res, await reportService.getMyReports(req.auth!.userId));
}

export async function all(req: Request, res: Response): Promise<void> {
  const query = req.query as { status?: 'open' | 'reviewing' | 'resolved' };
  sendData(res, await reportService.getAllReports(query.status));
}

export async function update(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await reportService.setReportStatus(
      req.auth!.userId,
      getStringParam(req, 'reportId'),
      req.body as ReportUpdateInput,
    ),
  );
}
