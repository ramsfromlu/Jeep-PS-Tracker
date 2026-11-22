import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { userContentLimiter } from '../../middleware/rate-limit';
import { validate } from '../../middleware/validate';
import * as controller from './sos.controller';
import { sosCreateSchema, sosIdParamSchema } from './sos.schemas';

export const sosRouter = Router();

sosRouter.post(
  '/',
  requireAuth,
  requireRole('driver'),
  userContentLimiter,
  validate(sosCreateSchema),
  asyncHandler(controller.raise),
);

export const adminSosRouter = Router();
adminSosRouter.use(requireAuth, requireRole('admin'));
adminSosRouter.get('/active', asyncHandler(controller.active));
adminSosRouter.post(
  '/:sosId/acknowledge',
  validate(sosIdParamSchema, 'params'),
  asyncHandler(controller.acknowledge),
);
adminSosRouter.post(
  '/:sosId/resolve',
  validate(sosIdParamSchema, 'params'),
  asyncHandler(controller.resolve),
);
