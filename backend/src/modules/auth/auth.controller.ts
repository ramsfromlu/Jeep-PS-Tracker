import type { Request, Response } from 'express';
import { sendData } from '../../lib/http';
import * as authService from './auth.service';
import type { LoginInput, RegisterInput, UpdateMeInput } from './auth.schemas';

export async function register(req: Request, res: Response): Promise<void> {
  const input = req.body as RegisterInput;
  const result = await authService.register(input, req.header('user-agent') ?? null);
  sendData(res, result, 201);
}

export async function login(req: Request, res: Response): Promise<void> {
  const input = req.body as LoginInput;
  const result = await authService.login(input, req.header('user-agent') ?? null);
  sendData(res, result);
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const input = req.body as { refreshToken: string };
  const result = await authService.refresh(input.refreshToken, req.header('user-agent') ?? null);
  sendData(res, result);
}

export async function logout(req: Request, res: Response): Promise<void> {
  const input = req.body as { refreshToken: string };
  await authService.logout(input.refreshToken);
  res.status(204).send();
}

export async function me(req: Request, res: Response): Promise<void> {
  const result = await authService.me(req.auth!.userId);
  sendData(res, result);
}

export async function updateMe(req: Request, res: Response): Promise<void> {
  const result = await authService.updateMe(req.auth!.userId, req.body as UpdateMeInput);
  sendData(res, result);
}
