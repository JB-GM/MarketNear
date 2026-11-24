import type { RequestHandler } from 'express';
import {
  interactionResponseSchema, interactionsResponseSchema, type PublicUser, type InteractionsQuery,
} from '@marketnear/shared';
import type { InteractionsService } from './interactions.service.js';

export function interactionsController(service: InteractionsService) {
  const start: RequestHandler = async (_req, res) => {
    const result = await service.start(res.locals.user as PublicUser, res.locals.chatId as string);
    res.status(result.created ? 201 : 200).json(interactionResponseSchema.parse({ interaction: result.interaction }));
  };
  const list: RequestHandler = async (_req, res) => {
    res.json(interactionsResponseSchema.parse(await service.list(
      res.locals.user as PublicUser, res.locals.chatQuery as InteractionsQuery,
    )));
  };
  const complete: RequestHandler = async (_req, res) => {
    res.json(interactionResponseSchema.parse({
      interaction: await service.complete(res.locals.user as PublicUser, res.locals.chatId as string),
    }));
  };
  return { start, list, complete };
}

