import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { chatIdParamsSchema, chatEmptyBodySchema } from '@marketnear/shared';
import { AppError } from './error.js';
export const chatId: RequestHandler = (req, res, next) => {
  const parsed = chatIdParamsSchema.safeParse(req.params);
  if (!parsed.success) throw new AppError(400, 'INVALID_INPUT', 'Identificador inválido.');
  res.locals.chatId = parsed.data.id;
  next();
};
export const chatEmptyBody: RequestHandler = (req, _res, next) => {
  if (!chatEmptyBodySchema.safeParse(req.body ?? {}).success) throw new AppError(400, 'INVALID_INPUT', 'Entrada inválida.');
  next();
};
export function chatQuery(schema: ZodType): RequestHandler {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) throw new AppError(400, 'INVALID_INPUT', 'Consulta inválida.');
    res.locals.chatQuery = parsed.data;
    next();
  };
}

