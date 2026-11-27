import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { validate } from '../../middleware/validate';
import * as controller from './notification.controller';
import { notificationTokenDeleteSchema, notificationTokenSchema } from './notification.schemas';

export const notificationRouter = Router();

notificationRouter.use(requireAuth);
notificationRouter.get('/', asyncHandler(controller.list));
notificationRouter.post('/read', asyncHandler(controller.markRead));
notificationRouter.post('/token', validate(notificationTokenSchema), asyncHandler(controller.registerToken));
notificationRouter.delete('/token', validate(notificationTokenDeleteSchema), asyncHandler(controller.removeToken));
notificationRouter.post('/test', requireRole('admin'), asyncHandler(controller.sendTest));
