import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { validate } from '../../middleware/validate';
import * as controller from './driver.controller';
import {
  driverDutySchema,
  driverIdParamSchema,
  driverProfileSchema,
  driverSummaryQuerySchema,
  driverTripsQuerySchema,
} from './driver.schemas';

export const driverRouter = Router();

driverRouter.use(requireAuth);

driverRouter.get('/me', requireRole('driver'), asyncHandler(controller.me));
driverRouter.patch(
  '/me',
  requireRole('driver'),
  validate(driverProfileSchema),
  asyncHandler(controller.updateMe),
);
driverRouter.post(
  '/me/duty',
  requireRole('driver'),
  validate(driverDutySchema),
  asyncHandler(controller.setDuty),
);
driverRouter.get(
  '/me/trips',
  requireRole('driver'),
  validate(driverTripsQuerySchema, 'query'),
  asyncHandler(controller.trips),
);
driverRouter.get(
  '/me/messages/count',
  requireRole('driver'),
  asyncHandler(controller.unreadCount),
);
driverRouter.get(
  '/me/summary',
  requireRole('driver'),
  validate(driverSummaryQuerySchema, 'query'),
  asyncHandler(controller.summary),
);
driverRouter.get(
  '/:driverId',
  validate(driverIdParamSchema, 'params'),
  asyncHandler(controller.publicDriver),
);
