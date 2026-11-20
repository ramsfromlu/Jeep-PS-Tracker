import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { validate } from '../../middleware/validate';
import * as controller from './alert.controller';
import {
  routeIdParamSchema,
  routeSubscriptionCreateSchema,
  stopAlertCreateSchema,
  stopAlertIdParamSchema,
} from './alert.schemas';

export const alertRouter = Router();

alertRouter.use(requireAuth, requireRole('student'));

alertRouter.get('/stops', asyncHandler(controller.listStopAlerts));
alertRouter.post('/stops', validate(stopAlertCreateSchema), asyncHandler(controller.createStopAlert));
alertRouter.delete(
  '/stops/:alertId',
  validate(stopAlertIdParamSchema, 'params'),
  asyncHandler(controller.deleteStopAlert),
);

alertRouter.get('/routes', asyncHandler(controller.listSubscriptions));
alertRouter.post('/routes', validate(routeSubscriptionCreateSchema), asyncHandler(controller.subscribe));
alertRouter.delete(
  '/routes/:routeId',
  validate(routeIdParamSchema, 'params'),
  asyncHandler(controller.unsubscribe),
);
