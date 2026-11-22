import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import { notFound } from '../../lib/errors';
import * as jeepneyService from './jeepney.service';
import { findJeepneyRow } from './jeepney.repository';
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

export async function publicInfo(req: Request, res: Response): Promise<void> {
  const row = await findJeepneyRow(getStringParam(req, 'jeepneyId'));
  if (!row) throw notFound('Jeepney not found', 'JEEPNEY_NOT_FOUND');
  sendData(res, {
    id: row.jeepney.id,
    plateNo: row.jeepney.plateNo,
    bodyNo: row.jeepney.bodyNo,
    capacity: row.jeepney.capacity,
    route: row.route ? { code: row.route.code, name: row.route.name, color: row.route.color } : null,
    driverFirstName: row.driverName ? row.driverName.split(' ')[0] : null,
    driverStatus: row.driverStatus,
  });
}
