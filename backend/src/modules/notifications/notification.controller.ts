import type { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { sendData } from '../../lib/http';
import * as repository from './notification.repository';
import { sendPushToUsers } from './notification.service';

export async function list(req: Request, res: Response): Promise<void> {
  const items = await repository.listNotifications(req.auth!.userId);
  sendData(res, { items });
}

export async function markRead(req: Request, res: Response): Promise<void> {
  await repository.markAllNotificationsRead(req.auth!.userId);
  sendData(res, { ok: true });
}

export async function registerToken(req: Request, res: Response): Promise<void> {
  const input = req.body as { token: string; platform: 'android' | 'ios' };
  await repository.upsertNotificationToken({
    id: randomUUID(),
    userId: req.auth!.userId,
    expoToken: input.token,
    platform: input.platform,
  });
  sendData(res, { ok: true }, 201);
}

export async function removeToken(req: Request, res: Response): Promise<void> {
  const input = req.body as { token: string };
  await repository.deleteNotificationToken(req.auth!.userId, input.token);
  res.status(204).send();
}

/** Admin-only diagnostic: send yourself a test notification. */
export async function sendTest(req: Request, res: Response): Promise<void> {
  await sendPushToUsers([req.auth!.userId], {
    type: 'test',
    title: 'Jeep PS Tracker',
    body: 'Push notifications are working.',
    data: { screen: 'notifications' },
  });
  sendData(res, { ok: true });
}
