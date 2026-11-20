import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import * as sosService from './sos.service';
import type { SosCreateInput } from './sos.schemas';

export async function raise(req: Request, res: Response): Promise<void> {
  sendData(res, await sosService.raiseSos(req.auth!.userId, req.body as SosCreateInput), 201);
}

export async function active(_req: Request, res: Response): Promise<void> {
  sendData(res, await sosService.getActiveSos());
}

export async function acknowledge(req: Request, res: Response): Promise<void> {
  sendData(res, await sosService.acknowledgeSos(req.auth!.userId, getStringParam(req, 'sosId')));
}

export async function resolve(req: Request, res: Response): Promise<void> {
  sendData(res, await sosService.resolveSos(req.auth!.userId, getStringParam(req, 'sosId')));
}
