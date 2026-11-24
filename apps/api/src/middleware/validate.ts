import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { AppError } from './error.js';

export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) return next(new AppError(400, 'INVALID_INPUT', 'Entrada inválida.'));
    req.body = result.data;
    next();
  };
}

