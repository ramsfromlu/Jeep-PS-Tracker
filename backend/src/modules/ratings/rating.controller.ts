import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import * as ratingService from './rating.service';
import type { RatingCreateInput, CrowdReportInput } from './rating.schemas';

export async function createRating(req: Request, res: Response): Promise<void> {
  const userId = req.currentUser?.id ?? req.auth?.userId;
  if (!userId) throw new Error('Missing user');
  const result = await ratingService.createRating(userId, req.body as RatingCreateInput);
  sendData(res, result, 201);
}

export async function getDriverRating(req: Request, res: Response): Promise<void> {
  const result = await ratingService.getDriverRating(getStringParam(req, 'driverId'));
  sendData(res, result);
}

export async function createCrowdReport(req: Request, res: Response): Promise<void> {
  const userId = req.currentUser?.id ?? req.auth?.userId;
  if (!userId) throw new Error('Missing user');
  const result = await ratingService.createCrowdReport(userId, req.body as CrowdReportInput);
  sendData(res, result, 201);
}

export async function getCrowdLevel(req: Request, res: Response): Promise<void> {
  const result = await ratingService.getCrowdLevel(getStringParam(req, 'jeepneyId'));
  sendData(res, { level: result });
}
