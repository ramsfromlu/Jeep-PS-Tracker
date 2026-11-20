import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import * as jeepneyService from './jeepney.service';
import type { JeepneyCreateInput, JeepneyUpdateInput } from './jeepney.schemas';

export async function list(_req: Request, res: Response): Promise<void> {
  sendData(res, await jeepneyService.listJeepneys());
}

export async function create(req: Request, res: Response): Promise<void> {
  sendData(res, await jeepneyService.createJeepney(req.body as JeepneyCreateInput), 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await jeepneyService.updateJeepney(
      getStringParam(req, 'jeepneyId'),
      req.body as JeepneyUpdateInput,
    ),
  );
}

export async function assign(req: Request, res: Response): Promise<void> {
  const input = req.body as { driverId: string | null };
  sendData(res, await jeepneyService.assignDriver(getStringParam(req, 'jeepneyId'), input.driverId));
}

export async function disable(req: Request, res: Response): Promise<void> {
  sendData(res, await jeepneyService.disableJeepney(getStringParam(req, 'jeepneyId')));
}
