import { z } from 'zod';

export const socketRouteSubscriptionSchema = z.object({
  routeId: z.string().uuid(),
  stopId: z.string().uuid().optional(),
});

export const socketJeepneySubscriptionSchema = z.object({
  jeepneyId: z.string().uuid(),
});

export const socketConversationSchema = z.object({
  conversationId: z.string().uuid(),
});

export const socketTypingSchema = z.object({
  conversationId: z.string().uuid(),
  isTyping: z.boolean(),
});

export const socketDeliveredSchema = z.object({
  conversationId: z.string().uuid(),
  messageIds: z.array(z.string().uuid()).min(1).max(100),
});
