import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import * as stopService from './stop.service';
import type { StopCreateInput, StopUpdateInput } from './stop.schemas';

export async function list(req: Request, res: Response): Promise<void> {
  const query = req.query as { q?: string; active?: string };
  const stops = await stopService.getAll({
    activeOnly: query.active !== 'false',
    query: query.q,
  });
  sendData(res, stops);
}

export async function create(req: Request, res: Response): Promise<void> {
  const stop = await stopService.createStop(req.body as StopCreateInput);
  sendData(res, stop, 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  const stop = await stopService.updateStop(
    getStringParam(req, 'stopId'),
    req.body as StopUpdateInput,
  );
  sendData(res, stop);
}

export async function disable(req: Request, res: Response): Promise<void> {
  const stop = await stopService.disableStop(getStringParam(req, 'stopId'));
  sendData(res, stop);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const stopId = getStringParam(req, 'stopId');
  const actorId = req.currentUser?.id ?? req.auth?.userId ?? 'unknown';
  await stopService.deleteStop(stopId, actorId);
  res.status(204).send();
}
