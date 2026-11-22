import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import * as controller from './rating.controller';
import { ratingCreateSchema, crowdReportSchema } from './rating.schemas';
import { z } from 'zod';

const driverIdParamSchema = z.object({ driverId: z.string().uuid() });
const jeepneyIdParamSchema = z.object({ jeepneyId: z.string().uuid() });

export const ratingRouter = Router();

ratingRouter.post('/', requireAuth, validate(ratingCreateSchema), asyncHandler(controller.createRating));
ratingRouter.get('/drivers/:driverId', requireAuth, validate(driverIdParamSchema, 'params'), asyncHandler(controller.getDriverRating));

export const crowdRouter = Router();
crowdRouter.post('/', requireAuth, validate(crowdReportSchema), asyncHandler(controller.createCrowdReport));
crowdRouter.get('/:jeepneyId', requireAuth, validate(jeepneyIdParamSchema, 'params'), asyncHandler(controller.getCrowdLevel));
