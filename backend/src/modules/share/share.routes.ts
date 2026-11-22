import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { userContentLimiter } from '../../middleware/rate-limit';
import { validate } from '../../middleware/validate';
import * as controller from './share.controller';
import { shareCreateSchema } from './share.schemas';
import { z } from 'zod';

const tokenParamSchema = z.object({ token: z.string().min(10).max(128) });
const idParamSchema = z.object({ id: z.string().uuid() });

export const shareRouter = Router();

// Public: view shared trip data
shareRouter.get('/:token', validate(tokenParamSchema, 'params'), asyncHandler(controller.get));

// Authenticated
shareRouter.post(
  '/',
  requireAuth,
  userContentLimiter,
  validate(shareCreateSchema),
  asyncHandler(controller.create),
);
shareRouter.get('/', requireAuth, asyncHandler(controller.list));
shareRouter.delete('/:id', requireAuth, validate(idParamSchema, 'params'), asyncHandler(controller.revoke));
