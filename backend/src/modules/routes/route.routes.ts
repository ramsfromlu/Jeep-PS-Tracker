import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { validate } from '../../middleware/validate';
import * as locationController from '../locations/location.controller';
import { routeLiveQuerySchema } from '../locations/location.schemas';
import * as controller from './route.controller';
import {
  listRoutesQuerySchema,
  routeCreateSchema,
  routeIdParamSchema,
  routeStopsSchema,
  routeUpdateSchema,
} from './route.schemas';

export const routeRouter = Router();

routeRouter.get('/', validate(listRoutesQuerySchema, 'query'), asyncHandler(controller.list));
routeRouter.get(
  '/:routeId/live',
  validate(routeIdParamSchema, 'params'),
  validate(routeLiveQuerySchema, 'query'),
  asyncHandler(locationController.routeLive),
);
routeRouter.get(
  '/:routeId',
  validate(routeIdParamSchema, 'params'),
  asyncHandler(controller.detail),
);

routeRouter.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate(routeCreateSchema),
  asyncHandler(controller.create),
);
routeRouter.patch(
  '/:routeId',
  requireAuth,
  requireRole('admin'),
  validate(routeIdParamSchema, 'params'),
  validate(routeUpdateSchema),
  asyncHandler(controller.update),
);
routeRouter.delete(
  '/:routeId',
  requireAuth,
  requireRole('admin'),
  validate(routeIdParamSchema, 'params'),
  asyncHandler(controller.disable),
);
routeRouter.put(
  '/:routeId/stops',
  requireAuth,
  requireRole('admin'),
  validate(routeIdParamSchema, 'params'),
  validate(routeStopsSchema),
  asyncHandler(controller.setStops),
);
