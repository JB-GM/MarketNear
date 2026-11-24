import type { RequestHandler } from 'express';
import { messageResponseSchema, messagesResponseSchema, type PublicUser, type MessagesQuery } from '@marketnear/shared';
import type { MessagesService } from './messages.service.js';

export function messagesController(service: MessagesService) {
  const send: RequestHandler = async (req, res) => {
    res.status(201).json(messageResponseSchema.parse({
      message: await service.send(res.locals.user as PublicUser, res.locals.chatId as string, req.body),
    }));
  };
  const list: RequestHandler = async (_req, res) => {
    res.json(messagesResponseSchema.parse(await service.list(
      res.locals.user as PublicUser, res.locals.chatId as string, res.locals.chatQuery as MessagesQuery,
    )));
  };
  const remove: RequestHandler = async (_req, res) => {
    await service.remove(res.locals.user as PublicUser, res.locals.chatId as string);
    res.status(204).end();
  };
  return { send, list, remove };
}

