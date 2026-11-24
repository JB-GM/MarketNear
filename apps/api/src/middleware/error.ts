import type { ErrorRequestHandler, RequestHandler } from 'express';

export class AppError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) { super(message); }
}
export const unavailable = () => new AppError(503, 'SERVICE_UNAVAILABLE', 'Servicio temporalmente no disponible.');
export const invalidOtp = () => new AppError(401, 'INVALID_OTP', 'Código inválido o vencido.');
export const unauthorized = () => new AppError(401, 'UNAUTHORIZED', 'Autenticación requerida.');
export const notFound: RequestHandler = (_req, _res, next) =>
  next(new AppError(404, 'NOT_FOUND', 'Recurso no encontrado.'));
export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (res.headersSent) return _next(error);
  let safe = new AppError(500, 'INTERNAL_ERROR', 'Error interno del servicio.');
  if (error instanceof AppError) safe = error;
  else if (typeof error === 'object' && error !== null && 'type' in error) {
    if (error.type === 'entity.too.large') safe = new AppError(413, 'PAYLOAD_TOO_LARGE', 'Solicitud demasiado grande.');
    if (error.type === 'entity.parse.failed') safe = new AppError(400, 'INVALID_INPUT', 'Entrada inválida.');
  }
  res.status(safe.status).json({ error: { code: safe.code, message: safe.message } });
};

