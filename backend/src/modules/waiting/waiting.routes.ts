import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { userContentLimiter } from '../../middleware/rate-limit';
import { validate } from '../../middleware/validate';
import * as controller from './waiting.controller';
import { waitingRequestCreateSchema } from './waiting.schemas';
import { z } from 'zod';

const idParamSchema = z.object({ id: z.string().uuid() });

export const waitingRouter = Router();

waitingRouter.post(
  '/',
  requireAuth,
  requireRole('student'),
  userContentLimiter,
  validate(waitingRequestCreateSchema),
  asyncHandler(controller.create),
);

waitingRouter.delete(
  '/:id',
  requireAuth,
  requireRole('student'),
  validate(idParamSchema, 'params'),
  asyncHandler(controller.cancel),
);

waitingRouter.get('/counts', requireAuth, asyncHandler(controller.counts));

waitingRouter.post(
  '/cleanup',
  requireAuth,
  requireRole('admin'),
  asyncHandler(controller.cleanup),
);
