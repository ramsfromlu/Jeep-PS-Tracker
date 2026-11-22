import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { validate } from '../../middleware/validate';
import * as controller from './fare.controller';
import { fareRuleCreateSchema, fareRuleUpdateSchema, fareCalculateSchema } from './fare.schemas';
import { z } from 'zod';

const idParamSchema = z.object({ id: z.string().uuid() });

export const fareRouter = Router();

fareRouter.get('/', requireAuth, asyncHandler(controller.list));
fareRouter.post('/', requireAuth, requireRole('admin'), validate(fareRuleCreateSchema), asyncHandler(controller.create));
fareRouter.patch('/:id', requireAuth, requireRole('admin'), validate(idParamSchema, 'params'), validate(fareRuleUpdateSchema), asyncHandler(controller.update));
fareRouter.delete('/:id', requireAuth, requireRole('admin'), validate(idParamSchema, 'params'), asyncHandler(controller.remove));
fareRouter.post('/calculate', requireAuth, validate(fareCalculateSchema), asyncHandler(controller.calculate));
