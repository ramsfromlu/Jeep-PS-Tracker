import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import * as fareService from './fare.service';
import type { FareRuleCreateInput, FareRuleUpdateInput, FareCalculateInput } from './fare.schemas';

export async function list(_req: Request, res: Response): Promise<void> {
  sendData(res, await fareService.listFareRules());
}

export async function create(req: Request, res: Response): Promise<void> {
  const result = await fareService.createFareRule(req.body as FareRuleCreateInput);
  sendData(res, result, 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  await fareService.updateFareRule(getStringParam(req, 'id'), req.body as FareRuleUpdateInput);
  sendData(res, { ok: true });
}

export async function remove(req: Request, res: Response): Promise<void> {
  await fareService.deleteFareRule(getStringParam(req, 'id'));
  res.status(204).send();
}

export async function calculate(req: Request, res: Response): Promise<void> {
  const result = await fareService.calculateFare(req.body as FareCalculateInput);
  sendData(res, result);
}
