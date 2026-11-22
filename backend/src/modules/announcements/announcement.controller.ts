import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import * as announcementService from './announcement.service';
import type { AnnouncementCreateInput, AnnouncementUpdateInput } from './announcement.schemas';

export async function list(req: Request, res: Response): Promise<void> {
  const userId = req.currentUser?.id ?? req.auth?.userId;
  const rows = await announcementService.listActive(userId);
  sendData(res, rows);
}

export async function listAll(_req: Request, res: Response): Promise<void> {
  const rows = await announcementService.listAll();
  sendData(res, rows);
}

export async function create(req: Request, res: Response): Promise<void> {
  const stop = await announcementService.create(req.body as AnnouncementCreateInput);
  sendData(res, stop, 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  const stop = await announcementService.update(getStringParam(req, 'id'), req.body as AnnouncementUpdateInput);
  sendData(res, stop);
}

export async function remove(req: Request, res: Response): Promise<void> {
  await announcementService.remove(getStringParam(req, 'id'));
  res.status(204).send();
}

export async function markRead(req: Request, res: Response): Promise<void> {
  const userId = req.currentUser?.id ?? req.auth?.userId;
  if (!userId) throw new Error('Missing user');
  await announcementService.markRead(getStringParam(req, 'id'), userId);
  res.status(204).send();
}
