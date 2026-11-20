import { Router } from 'express';
import { asyncHandler } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { validate } from '../../middleware/validate';
import * as controller from './conversation.controller';
import {
  conversationIdParamSchema,
  createConversationSchema,
  deliveredSchema,
  messageQuerySchema,
  sendMessageSchema,
} from './conversation.schemas';

export const conversationRouter = Router();

conversationRouter.use(requireAuth);

conversationRouter.get('/', asyncHandler(controller.list));
conversationRouter.post(
  '/',
  requireRole('student'),
  validate(createConversationSchema),
  asyncHandler(controller.create),
);
conversationRouter.get(
  '/:conversationId/messages',
  validate(conversationIdParamSchema, 'params'),
  validate(messageQuerySchema, 'query'),
  asyncHandler(controller.messages),
);
conversationRouter.post(
  '/:conversationId/messages',
  validate(conversationIdParamSchema, 'params'),
  validate(sendMessageSchema),
  asyncHandler(controller.send),
);
conversationRouter.post(
  '/:conversationId/read',
  validate(conversationIdParamSchema, 'params'),
  asyncHandler(controller.read),
);
conversationRouter.post(
  '/:conversationId/delivered',
  validate(conversationIdParamSchema, 'params'),
  validate(deliveredSchema),
  asyncHandler(controller.delivered),
);
