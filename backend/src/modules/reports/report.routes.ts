import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { userContentLimiter } from '../../middleware/rate-limit';
import { validate } from '../../middleware/validate';
import * as controller from './report.controller';
import {
  reportCreateSchema,
  reportIdParamSchema,
  reportListQuerySchema,
  reportUpdateSchema,
} from './report.schemas';

export const reportRouter = Router();

reportRouter.use(requireAuth);
reportRouter.post('/', userContentLimiter, validate(reportCreateSchema), asyncHandler(controller.create));
reportRouter.get('/mine', asyncHandler(controller.mine));

export const adminReportRouter = Router();
adminReportRouter.use(requireAuth, requireRole('admin'));
adminReportRouter.get(
  '/',
  validate(reportListQuerySchema, 'query'),
  asyncHandler(controller.all),
);
adminReportRouter.patch(
  '/:reportId',
  validate(reportIdParamSchema, 'params'),
  validate(reportUpdateSchema),
  asyncHandler(controller.update),
);
