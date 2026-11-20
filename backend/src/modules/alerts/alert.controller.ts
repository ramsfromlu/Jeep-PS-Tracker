import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import * as alertService from './alert.service';
import type { RouteSubscriptionCreateInput, StopAlertCreateInput } from './alert.schemas';

export async function listStopAlerts(req: Request, res: Response): Promise<void> {
  sendData(res, await alertService.getStopAlerts(req.auth!.userId));
}

export async function createStopAlert(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await alertService.createStopAlert(req.auth!.userId, req.body as StopAlertCreateInput),
    201,
  );
}

export async function deleteStopAlert(req: Request, res: Response): Promise<void> {
  sendData(res, await alertService.removeStopAlert(req.auth!.userId, getStringParam(req, 'alertId')));
}

export async function listSubscriptions(req: Request, res: Response): Promise<void> {
  sendData(res, await alertService.getRouteSubscriptions(req.auth!.userId));
}

export async function subscribe(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await alertService.subscribeToRoute(
      req.auth!.userId,
      req.body as RouteSubscriptionCreateInput,
    ),
    201,
  );
}

export async function unsubscribe(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await alertService.unsubscribeFromRoute(req.auth!.userId, getStringParam(req, 'routeId')),
  );
}
