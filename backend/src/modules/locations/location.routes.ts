import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { validate } from '../../middleware/validate';
import * as controller from './location.controller';
import {
  historyQuerySchema,
  liveQuerySchema,
  locationBatchSchema,
  locationPointSchema,
  nearestQuerySchema,
} from './location.schemas';

export const locationRouter = Router();

locationRouter.post(
  '/',
  requireAuth,
  requireRole('driver'),
  validate(locationPointSchema),
  asyncHandler(controller.ingest),
);
locationRouter.post(
  '/batch',
  requireAuth,
  requireRole('driver'),
  validate(locationBatchSchema),
  asyncHandler(controller.batch),
);
locationRouter.get('/live', requireAuth, validate(liveQuerySchema, 'query'), asyncHandler(controller.live));
locationRouter.get(
  '/nearest',
  requireAuth,
  validate(nearestQuerySchema, 'query'),
  asyncHandler(controller.nearest),
);
locationRouter.get(
  '/history',
  requireAuth,
  requireRole('admin', 'driver'),
  validate(historyQuerySchema, 'query'),
  asyncHandler(controller.history),
);
