import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { validate } from '../../middleware/validate';
import * as controller from './jeepney.controller';
import {
  jeepneyAssignSchema,
  jeepneyCreateSchema,
  jeepneyIdParamSchema,
  jeepneyUpdateSchema,
} from './jeepney.schemas';

export const jeepneyRouter = Router();

// Public (limited) jeepney info for QR scans
jeepneyRouter.get('/:jeepneyId/public', asyncHandler(controller.publicInfo));

jeepneyRouter.use(requireAuth, requireRole('admin'));
jeepneyRouter.get('/', asyncHandler(controller.list));
jeepneyRouter.post('/', validate(jeepneyCreateSchema), asyncHandler(controller.create));
jeepneyRouter.patch(
  '/:jeepneyId',
  validate(jeepneyIdParamSchema, 'params'),
  validate(jeepneyUpdateSchema),
  asyncHandler(controller.update),
);
jeepneyRouter.patch(
  '/:jeepneyId/assign',
  validate(jeepneyIdParamSchema, 'params'),
  validate(jeepneyAssignSchema),
  asyncHandler(controller.assign),
);
jeepneyRouter.delete(
  '/:jeepneyId',
  validate(jeepneyIdParamSchema, 'params'),
  asyncHandler(controller.disable),
);
