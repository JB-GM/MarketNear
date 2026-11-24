import { Router, type RequestHandler } from 'express';
import { sendMessageSchema, messagesQuerySchema } from '@marketnear/shared';
import { chatId, chatEmptyBody, chatQuery } from '../../middleware/chat-validation.js';
import { validateBody } from '../../middleware/validate.js';
import type { MessagesService } from './messages.service.js';
import type { createMessageLimits } from './message-rate-limit.js';
import { messagesController } from './messages.controller.js';

export function messagesRoutes(
  auth: RequestHandler, service: MessagesService, limits: ReturnType<typeof createMessageLimits>,
) {
  const router = Router();
  const controller = messagesController(service);
  router.get('/interactions/:id/messages', auth, limits.readIp, limits.readUser,
    chatId, chatQuery(messagesQuerySchema), controller.list);
  router.post('/interactions/:id/messages', auth, limits.sendIp, limits.sendUser,
    chatId, validateBody(sendMessageSchema), controller.send);
  router.delete('/messages/:id', auth, limits.deleteUser, chatId, chatEmptyBody, controller.remove);
  return router;
}

