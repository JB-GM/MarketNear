import { Router, type RequestHandler } from 'express';
import { interactionsQuerySchema } from '@marketnear/shared';
import { chatId, chatEmptyBody, chatQuery } from '../../middleware/chat-validation.js';
import type { InteractionsService } from './interactions.service.js';
import { interactionsController } from './interactions.controller.js';

export function contactRoutes(auth: RequestHandler, service: InteractionsService, limit: RequestHandler) {
  const router = Router();
  router.post('/:id/interactions', auth, limit, chatId, chatEmptyBody, interactionsController(service).start);
  return router;
}
export function interactionsRoutes(auth: RequestHandler, service: InteractionsService) {
  const router = Router();
  const controller = interactionsController(service);
  router.use(auth);
  router.get('/', chatQuery(interactionsQuerySchema), controller.list);
  router.patch('/:id/complete', chatId, chatEmptyBody, controller.complete);
  return router;
}

