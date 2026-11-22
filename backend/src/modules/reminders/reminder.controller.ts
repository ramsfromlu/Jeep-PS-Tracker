import type { Request, Response } from 'express';
import { sendData } from '../../lib/http';
import * as reminderService from './reminder.service';
import type { ReminderUpdateInput } from './reminder.schemas';

function userId(req: Request): string {
  const id = req.currentUser?.id ?? req.auth?.userId;
  if (!id) throw new Error('Missing user');
  return id;
}

export async function get(req: Request, res: Response): Promise<void> {
  sendData(res, await reminderService.getReminder(userId(req)));
}

export async function update(req: Request, res: Response): Promise<void> {
  sendData(res, await reminderService.updateReminder(userId(req), req.body as ReminderUpdateInput));
}
