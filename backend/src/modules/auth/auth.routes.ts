import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { authLimiter } from '../../middleware/rate-limit';
import { validate } from '../../middleware/validate';
import * as controller from './auth.controller';
import { loginSchema, refreshSchema, registerSchema, updateMeSchema } from './auth.schemas';

export const authRouter = Router();

authRouter.post('/register', authLimiter, validate(registerSchema), asyncHandler(controller.register));
authRouter.post('/login', authLimiter, validate(loginSchema), asyncHandler(controller.login));
authRouter.post('/refresh', validate(refreshSchema), asyncHandler(controller.refresh));
authRouter.post('/logout', requireAuth, validate(refreshSchema), asyncHandler(controller.logout));
authRouter.get('/me', requireAuth, asyncHandler(controller.me));
authRouter.patch('/me', requireAuth, validate(updateMeSchema), asyncHandler(controller.updateMe));
