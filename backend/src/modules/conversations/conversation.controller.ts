import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import * as conversationService from './conversation.service';
import type { SendMessageInput } from './conversation.schemas';

export async function list(req: Request, res: Response): Promise<void> {
  sendData(res, await conversationService.listForUser(req.auth!));
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = req.body as { driverId: string };
  sendData(res, await conversationService.createForStudent(req.auth!.userId, input.driverId), 201);
}

export async function messages(req: Request, res: Response): Promise<void> {
  const query = req.query as { before?: Date; limit?: number };
  const result = await conversationService.getMessages(
    req.auth!,
    getStringParam(req, 'conversationId'),
    query.before,
    query.limit ?? 40,
  );
  sendData(res, result);
}

export async function send(req: Request, res: Response): Promise<void> {
  const input = req.body as SendMessageInput;
  const message = await conversationService.sendMessage(
    req.auth!,
    getStringParam(req, 'conversationId'),
    input.body,
    req.currentUser!.displayName,
  );
  sendData(res, message, 201);
}

export async function read(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await conversationService.markRead(req.auth!, getStringParam(req, 'conversationId')),
  );
}

export async function delivered(req: Request, res: Response): Promise<void> {
  const input = req.body as { messageIds: string[] };
  sendData(
    res,
    await conversationService.markDelivered(
      req.auth!,
      getStringParam(req, 'conversationId'),
      input.messageIds,
    ),
  );
}
