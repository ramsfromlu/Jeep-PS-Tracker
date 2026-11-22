import type { Request, Response } from 'express';
import { getStringParam, parsePagination, sendData } from '../../lib/http';
import * as driverService from './driver.service';
import type { DriverDutyInput, DriverProfileInput } from './driver.schemas';

export async function me(req: Request, res: Response): Promise<void> {
  sendData(res, await driverService.getMe(req.auth!.userId));
}

export async function updateMe(req: Request, res: Response): Promise<void> {
  sendData(res, await driverService.updateProfile(req.auth!.userId, req.body as DriverProfileInput));
}

export async function setDuty(req: Request, res: Response): Promise<void> {
  sendData(res, await driverService.setDuty(req.auth!.userId, req.body as DriverDutyInput));
}

export async function trips(req: Request, res: Response): Promise<void> {
  const { page, pageSize } = parsePagination(req.query as { page?: unknown; pageSize?: unknown });
  const result = await driverService.getTrips(req.auth!.userId, page, pageSize);
  sendData(res, { ...result, page, pageSize, items: result.items });
}

export async function unreadCount(req: Request, res: Response): Promise<void> {
  const count = await driverService.getUnreadCount(req.auth!.userId);
  sendData(res, { count });
}

export async function publicDriver(req: Request, res: Response): Promise<void> {
  sendData(res, await driverService.getPublicDriver(getStringParam(req, 'driverId')));
}

export async function summary(req: Request, res: Response): Promise<void> {
  const date = typeof req.query.date === 'string' ? req.query.date : undefined;
  sendData(res, await driverService.getDailySummary(req.auth!.userId, date));
}
