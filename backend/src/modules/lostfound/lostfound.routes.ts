import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { userContentLimiter } from '../../middleware/rate-limit';
import { validate } from '../../middleware/validate';
import * as controller from './lostfound.controller';
import {
  lostFoundCreateSchema,
  lostFoundIdParamSchema,
  lostFoundQuerySchema,
  lostFoundUpdateSchema,
} from './lostfound.schemas';

export const lostFoundRouter = Router();

lostFoundRouter.use(requireAuth);

lostFoundRouter.post(
  '/',
  userContentLimiter,
  validate(lostFoundCreateSchema),
  asyncHandler(controller.create),
);
lostFoundRouter.get('/mine', asyncHandler(controller.mine));
lostFoundRouter.get(
  '/',
  requireRole('admin'),
  validate(lostFoundQuerySchema, 'query'),
  asyncHandler(controller.all),
);
lostFoundRouter.patch(
  '/:id',
  requireRole('admin'),
  validate(lostFoundIdParamSchema, 'params'),
  validate(lostFoundUpdateSchema),
  asyncHandler(controller.update),
);
