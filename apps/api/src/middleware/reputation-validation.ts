import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { reputationIdParamsSchema } from '@marketnear/shared';
import { AppError } from './error.js';
export const reputationId: RequestHandler = (req, res, next) => {
  const parsed = reputationIdParamsSchema.safeParse(req.params);
  if (!parsed.success) throw new AppError(400, 'INVALID_INPUT', 'Identificador inválido.');
  res.locals.reputationId = parsed.data.id;
  next();
};
export function reputationQuery(schema: ZodType): RequestHandler {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) throw new AppError(400, 'INVALID_INPUT', 'Consulta inválida.');
    res.locals.reputationQuery = parsed.data;
    next();
  };
}
