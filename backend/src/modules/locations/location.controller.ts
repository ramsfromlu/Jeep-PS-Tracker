import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import type { LocationBatchInput, LocationPointInput } from './location.schemas';
import * as locationService from './location.service';

export async function ingest(req: Request, res: Response): Promise<void> {
  const result = await locationService.ingestPoint(req.auth!.userId, req.body as LocationPointInput);
  sendData(res, result);
}

export async function batch(req: Request, res: Response): Promise<void> {
  const input = req.body as LocationBatchInput;
  const result = await locationService.ingestBatch(req.auth!.userId, input.points);
  sendData(res, result);
}

export async function live(req: Request, res: Response): Promise<void> {
  const query = req.query as { routeId?: string };
  const items = await locationService.getLiveLocations(query.routeId);
  sendData(res, { items, serverTime: new Date() });
}

export async function nearest(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as {
    lat: number;
    lng: number;
    routeId?: string;
    stopId?: string;
    limit?: number;
  };
  sendData(
    res,
    await locationService.getNearest({
      lat: Number(query.lat),
      lng: Number(query.lng),
      routeId: query.routeId,
      stopId: query.stopId,
      limit: query.limit,
    }),
  );
}

export async function history(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as {
    jeepneyId: string;
    from?: Date;
    to?: Date;
    limit?: number;
  };
  const items = await locationService.historyFor(
    { userId: req.auth!.userId, role: req.auth!.role },
    query,
  );
  sendData(res, { items });
}

export async function routeLive(req: Request, res: Response): Promise<void> {
  const query = req.query as { stopId?: string };
  sendData(res, await locationService.getRouteLive(getStringParam(req, 'routeId'), query.stopId));
}

export async function cleanup(req: Request, res: Response): Promise<void> {
  const query = req.query as { days?: number };
  sendData(res, await locationService.cleanupHistory(query.days ? Number(query.days) : undefined));
}
