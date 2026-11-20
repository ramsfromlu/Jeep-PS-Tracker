import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { validate } from '../../middleware/validate';
import * as controller from './stop.controller';
import {
  listStopsQuerySchema,
  stopCreateSchema,
  stopIdParamSchema,
  stopUpdateSchema,
} from './stop.schemas';

export const stopRouter = Router();

stopRouter.get('/', validate(listStopsQuerySchema, 'query'), asyncHandler(controller.list));
stopRouter.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate(stopCreateSchema),
  asyncHandler(controller.create),
);
stopRouter.patch(
  '/:stopId',
  requireAuth,
  requireRole('admin'),
  validate(stopIdParamSchema, 'params'),
  validate(stopUpdateSchema),
  asyncHandler(controller.update),
);
stopRouter.delete(
  '/:stopId',
  requireAuth,
  requireRole('admin'),
  validate(stopIdParamSchema, 'params'),
  asyncHandler(controller.disable),
);
