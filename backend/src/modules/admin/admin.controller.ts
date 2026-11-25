import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import { cleanupHistory } from '../locations/location.service';
import * as adminService from './admin.service';
import type {
  AdminApproveInput,
  AdminDriverPatchInput,
  AdminOverviewInput,
} from './admin.schemas';

export async function stats(_req: Request, res: Response): Promise<void> {
  sendData(res, await adminService.stats());
}

export async function drivers(req: Request, res: Response): Promise<void> {
  const query = req.query as { approval?: 'pending' | 'approved' | 'all' };
  sendData(res, await adminService.drivers(query.approval ?? 'all'));
}

export async function approve(req: Request, res: Response): Promise<void> {
  const body = req.body as AdminApproveInput;
  sendData(
    res,
    await adminService.approveDriver(
      req.auth!.userId,
      getStringParam(req, 'driverId'),
      body.jeepneyId,
    ),
  );
}

export async function reject(req: Request, res: Response): Promise<void> {
  sendData(res, await adminService.rejectDriver(req.auth!.userId, getStringParam(req, 'driverId')));
}

export async function patch(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await adminService.patchDriver(
      req.auth!.userId,
      getStringParam(req, 'driverId'),
      req.body as AdminDriverPatchInput,
    ),
  );
}

export async function forceOffline(req: Request, res: Response): Promise<void> {
  sendData(res, await adminService.forceDriverOffline(getStringParam(req, 'driverId')));
}

export async function live(_req: Request, res: Response): Promise<void> {
  sendData(res, await adminService.liveSnapshot());
}

export async function users(req: Request, res: Response): Promise<void> {
  const query = req.query as { role?: 'student' | 'driver' | 'admin' };
  sendData(res, await adminService.users(query.role));
}

export async function trips(req: Request, res: Response): Promise<void> {
  const query = req.query as {
    routeId?: string;
    status?: 'active' | 'completed';
    from?: Date;
    to?: Date;
    page?: number;
    pageSize?: number;
  };
  sendData(
    res,
    await adminService.trips({
      routeId: query.routeId,
      status: query.status,
      from: query.from,
      to: query.to,
      page: Number(query.page ?? 1),
      pageSize: Number(query.pageSize ?? 20),
    }),
  );
}

export async function analytics(_req: Request, res: Response): Promise<void> {
  sendData(res, await adminService.routeAnalytics());
}

export async function demand(_req: Request, res: Response): Promise<void> {
  sendData(res, await adminService.demandAnalytics());
}

export async function overview(req: Request, res: Response): Promise<void> {
  const query = req.query as AdminOverviewInput;
  sendData(res, await adminService.overview(query.period ?? 'week'));
}

export async function cleanup(req: Request, res: Response): Promise<void> {
  const query = req.query as { days?: number };
  sendData(res, await cleanupHistory(query.days));
}
