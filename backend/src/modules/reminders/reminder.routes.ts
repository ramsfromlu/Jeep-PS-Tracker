import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import * as controller from './reminder.controller';
import { reminderUpdateSchema } from './reminder.schemas';

export const reminderRouter = Router();

reminderRouter.use(requireAuth);

reminderRouter.get('/me', asyncHandler(controller.get));
reminderRouter.put('/me', validate(reminderUpdateSchema), asyncHandler(controller.update));
