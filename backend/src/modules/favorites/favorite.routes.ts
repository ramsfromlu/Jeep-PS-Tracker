import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { validate } from '../../middleware/validate';
import * as controller from './favorite.controller';
import { favoriteCreateSchema, favoriteIdParamSchema } from './favorite.schemas';

export const favoriteRouter = Router();

favoriteRouter.use(requireAuth, requireRole('student'));
favoriteRouter.get('/', asyncHandler(controller.list));
favoriteRouter.post('/', validate(favoriteCreateSchema), asyncHandler(controller.create));
favoriteRouter.delete(
  '/:favoriteId',
  validate(favoriteIdParamSchema, 'params'),
  asyncHandler(controller.remove),
);
