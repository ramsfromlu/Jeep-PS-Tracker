import { z } from 'zod';

export const conversationIdParamSchema = z.object({ conversationId: z.string().uuid() });

export const createConversationSchema = z.object({
  driverId: z.string().uuid(),
});

export const messageQuerySchema = z.object({
  before: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1, 'Message cannot be empty').max(1000),
});

export const deliveredSchema = z.object({
  messageIds: z.array(z.string().uuid()).min(1).max(100),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
