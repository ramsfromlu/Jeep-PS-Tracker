import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { validate } from '../../middleware/validate';
import * as controller from './announcement.controller';
import {
  announcementCreateSchema,
  announcementIdParamSchema,
  announcementUpdateSchema,
} from './announcement.schemas';
import { z } from 'zod';

const listQuerySchema = z.object({ all: z.enum(['true', 'false']).optional() });

export const announcementRouter = Router();

announcementRouter.get('/', requireAuth, validate(listQuerySchema, 'query'), asyncHandler(controller.list));
announcementRouter.get('/all', requireAuth, requireRole('admin'), asyncHandler(controller.listAll));
announcementRouter.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate(announcementCreateSchema),
  asyncHandler(controller.create),
);
announcementRouter.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validate(announcementIdParamSchema, 'params'),
  validate(announcementUpdateSchema),
  asyncHandler(controller.update),
);
announcementRouter.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validate(announcementIdParamSchema, 'params'),
  asyncHandler(controller.remove),
);
announcementRouter.post(
  '/:id/read',
  requireAuth,
  validate(announcementIdParamSchema, 'params'),
  asyncHandler(controller.markRead),
);
