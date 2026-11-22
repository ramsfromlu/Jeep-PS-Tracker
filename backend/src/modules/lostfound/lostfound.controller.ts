import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import * as service from './lostfound.service';
import type { LostFoundCreateInput, LostFoundUpdateInput } from './lostfound.schemas';

function userId(req: Request): string {
  const id = req.currentUser?.id ?? req.auth?.userId;
  if (!id) throw new Error('Missing user');
  return id;
}

export async function create(req: Request, res: Response): Promise<void> {
  sendData(res, await service.create(userId(req), req.body as LostFoundCreateInput), 201);
}

export async function mine(req: Request, res: Response): Promise<void> {
  sendData(res, await service.listMine(userId(req)));
}

export async function all(req: Request, res: Response): Promise<void> {
  const status = req.query.status as string | undefined;
  sendData(
    res,
    await service.listAll(
      status === 'open' || status === 'claimed' || status === 'closed' ? status : undefined,
    ),
  );
}

export async function update(req: Request, res: Response): Promise<void> {
  sendData(res, await service.update(getStringParam(req, 'id'), req.body as LostFoundUpdateInput));
}
