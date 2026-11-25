import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { validate } from '../../middleware/validate';
import * as controller from './admin.controller';
import * as stopController from '../stops/stop.controller';
import { stopIdParamSchema } from '../stops/stop.schemas';
import {
  adminApproveSchema,
  adminDriverIdParamSchema,
  adminDriverPatchSchema,
  adminDriversQuerySchema,
  adminOverviewQuerySchema,
  adminTripsQuerySchema,
  adminUsersQuerySchema,
  cleanupQuerySchema,
} from './admin.schemas';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));

adminRouter.get('/stats', asyncHandler(controller.stats));
adminRouter.get(
  '/drivers',
  validate(adminDriversQuerySchema, 'query'),
  asyncHandler(controller.drivers),
);
adminRouter.post(
  '/drivers/:driverId/approve',
  validate(adminDriverIdParamSchema, 'params'),
  validate(adminApproveSchema),
  asyncHandler(controller.approve),
);
adminRouter.post(
  '/drivers/:driverId/reject',
  validate(adminDriverIdParamSchema, 'params'),
  asyncHandler(controller.reject),
);
adminRouter.patch(
  '/drivers/:driverId',
  validate(adminDriverIdParamSchema, 'params'),
  validate(adminDriverPatchSchema),
  asyncHandler(controller.patch),
);
adminRouter.post(
  '/drivers/:driverId/force-offline',
  validate(adminDriverIdParamSchema, 'params'),
  asyncHandler(controller.forceOffline),
);
adminRouter.get('/live', asyncHandler(controller.live));
adminRouter.get(
  '/users',
  validate(adminUsersQuerySchema, 'query'),
  asyncHandler(controller.users),
);
adminRouter.get(
  '/trips',
  validate(adminTripsQuerySchema, 'query'),
  asyncHandler(controller.trips),
);
adminRouter.get('/analytics/routes', asyncHandler(controller.analytics));
adminRouter.get('/analytics/demand', asyncHandler(controller.demand));
adminRouter.get(
  '/analytics/overview',
  validate(adminOverviewQuerySchema, 'query'),
  asyncHandler(controller.overview),
);
adminRouter.post(
  '/locations/cleanup',
  validate(cleanupQuerySchema, 'query'),
  asyncHandler(controller.cleanup),
);
adminRouter.delete(
  '/stops/:stopId',
  validate(stopIdParamSchema, 'params'),
  asyncHandler(stopController.remove),
);
