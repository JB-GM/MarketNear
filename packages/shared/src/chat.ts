import { z } from 'zod';
import { objectIdSchema } from './auth.js';

export const CHAT_POLL_INTERVAL_MS = 4000;
export const messageTextSchema = z.string().trim().min(1).max(500)
  .refine(value => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value),
    'El texto no admite caracteres de control, salvo tabulaciones y saltos de línea.');
export const sendMessageSchema = z.strictObject({ text: messageTextSchema });
export const chatEmptyBodySchema = z.strictObject({});
export const chatIdParamsSchema = z.strictObject({ id: objectIdSchema });
export const interactionsQuerySchema = z.strictObject({
  limit: z.string().regex(/^[0-9]{1,2}$/).transform(Number).pipe(z.number().int().min(1).max(50)).default(20),
  before: objectIdSchema.optional(),
});
export const messagesQuerySchema = z.strictObject({
  after: z.iso.datetime().optional(),
  epoch: z.uuid().optional(),
  limit: z.string().regex(/^[0-9]{1,3}$/).transform(Number).pipe(z.number().int().min(1).max(100)).default(100),
});
export const publicInteractionSchema = z.strictObject({
  id: objectIdSchema, listingId: objectIdSchema, buyerId: objectIdSchema, sellerId: objectIdSchema,
  status: z.enum(['abierta', 'completada']), createdAt: z.iso.datetime(),
  completedAt: z.iso.datetime().nullable(), listingTitle: z.string(),
  listingAvailable: z.boolean(),
  counterpart: z.strictObject({ id: objectIdSchema, name: z.string() }),
});
export const interactionResponseSchema = z.strictObject({ interaction: publicInteractionSchema });
export const interactionsResponseSchema = z.strictObject({
  items: z.array(publicInteractionSchema), nextBefore: objectIdSchema.nullable(),
});
export const publicMessageSchema = z.strictObject({
  id: objectIdSchema, interactionId: objectIdSchema, senderId: objectIdSchema,
  text: messageTextSchema.nullable(), createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(), deletedAt: z.iso.datetime().nullable(),
}).refine(v => v.deletedAt === null ? v.text !== null : v.text === null);
export const messageResponseSchema = z.strictObject({ message: publicMessageSchema });
export const messagesResponseSchema = z.strictObject({
  messages: z.array(publicMessageSchema), nextAfter: z.iso.datetime().nullable(),
  hasMore: z.boolean(), epoch: z.uuid(), reset: z.boolean(),
  pollIntervalMs: z.literal(CHAT_POLL_INTERVAL_MS),
});
export type InteractionsQuery = z.infer<typeof interactionsQuerySchema>;
export type MessagesQuery = z.infer<typeof messagesQuerySchema>;
export type PublicInteraction = z.infer<typeof publicInteractionSchema>;
export type PublicMessage = z.infer<typeof publicMessageSchema>;
export type SendMessage = z.infer<typeof sendMessageSchema>;
