import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { userContentLimiter } from '../../middleware/rate-limit';
import { validate } from '../../middleware/validate';
import * as controller from './rating.controller';
import { ratingCreateSchema, crowdReportSchema } from './rating.schemas';
import { z } from 'zod';

const driverIdParamSchema = z.object({ driverId: z.string().uuid() });
const jeepneyIdParamSchema = z.object({ jeepneyId: z.string().uuid() });

export const ratingRouter = Router();

ratingRouter.post(
  '/',
  requireAuth,
  userContentLimiter,
  validate(ratingCreateSchema),
  asyncHandler(controller.createRating),
);
ratingRouter.get('/drivers/:driverId', requireAuth, validate(driverIdParamSchema, 'params'), asyncHandler(controller.getDriverRating));

export const crowdRouter = Router();
crowdRouter.post(
  '/',
  requireAuth,
  userContentLimiter,
  validate(crowdReportSchema),
  asyncHandler(controller.createCrowdReport),
);
crowdRouter.get('/:jeepneyId', requireAuth, validate(jeepneyIdParamSchema, 'params'), asyncHandler(controller.getCrowdLevel));
