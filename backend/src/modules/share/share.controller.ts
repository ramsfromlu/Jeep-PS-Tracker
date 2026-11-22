import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import * as shareService from './share.service';
import type { ShareCreateInput } from './share.schemas';

export async function create(req: Request, res: Response): Promise<void> {
  const userId = req.currentUser?.id ?? req.auth?.userId;
  if (!userId) throw new Error('Missing user');
  const result = await shareService.createShareLink(userId, req.body as ShareCreateInput);
  sendData(res, result, 201);
}

export async function get(req: Request, res: Response): Promise<void> {
  const token = getStringParam(req, 'token');
  const result = await shareService.getSharedData(token);
  sendData(res, result);
}

export async function revoke(req: Request, res: Response): Promise<void> {
  const userId = req.currentUser?.id ?? req.auth?.userId;
  if (!userId) throw new Error('Missing user');
  await shareService.revokeShareLink(userId, getStringParam(req, 'id'));
  res.status(204).send();
}

export async function list(req: Request, res: Response): Promise<void> {
  const userId = req.currentUser?.id ?? req.auth?.userId;
  if (!userId) throw new Error('Missing user');
  const result = await shareService.listShareLinks(userId);
  sendData(res, result);
}
