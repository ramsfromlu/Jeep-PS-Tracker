import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import * as waitingService from './waiting.service';
import type { WaitingRequestCreateInput } from './waiting.schemas';

export async function create(req: Request, res: Response): Promise<void> {
  const input = req.body as WaitingRequestCreateInput;
  const userId = req.currentUser?.id ?? req.auth?.userId;
  if (!userId) throw new Error('Missing user');
  const result = await waitingService.createWaitingRequest(userId, input.routeId, input.stopId);
  sendData(res, result, 201);
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const userId = req.currentUser?.id ?? req.auth?.userId;
  if (!userId) throw new Error('Missing user');
  await waitingService.cancelWaitingRequest(userId, getStringParam(req, 'id'));
  res.status(204).send();
}

export async function counts(req: Request, res: Response): Promise<void> {
  const routeId = req.query.routeId as string | undefined;
  const result = await waitingService.getWaitingCounts(routeId);
  sendData(res, result);
}

export async function cleanup(_req: Request, res: Response): Promise<void> {
  await waitingService.expireStaleRequests();
  sendData(res, { ok: true });
}
