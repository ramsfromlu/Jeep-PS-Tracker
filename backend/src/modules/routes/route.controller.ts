import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import type { RouteCreateInput, RouteStopsInput, RouteUpdateInput } from './route.schemas';
import * as routeService from './route.service';

export async function list(req: Request, res: Response): Promise<void> {
  const query = req.query as { active?: string; includeInactiveStops?: string };
  const routes = await routeService.listRoutes({
    activeOnly: query.active !== 'false',
    includeInactiveStops: query.includeInactiveStops === 'true',
  });
  sendData(res, routes);
}

export async function detail(req: Request, res: Response): Promise<void> {
  const route = await routeService.getRoute(getStringParam(req, 'routeId'), {
    includeInactiveStops: true,
  });
  sendData(res, route);
}

export async function create(req: Request, res: Response): Promise<void> {
  const route = await routeService.createRoute(req.body as RouteCreateInput);
  sendData(res, route, 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  const route = await routeService.updateRoute(
    getStringParam(req, 'routeId'),
    req.body as RouteUpdateInput,
  );
  sendData(res, route);
}

export async function disable(req: Request, res: Response): Promise<void> {
  const route = await routeService.disableRoute(getStringParam(req, 'routeId'));
  sendData(res, route);
}

export async function setStops(req: Request, res: Response): Promise<void> {
  const route = await routeService.setRouteStops(
    getStringParam(req, 'routeId'),
    req.body as RouteStopsInput,
  );
  sendData(res, route);
}
