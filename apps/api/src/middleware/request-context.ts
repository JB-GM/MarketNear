import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

export function requestContext(logRequests: boolean, logger: (line: string) => void = console.info): RequestHandler {
  return (req, res, next) => {
    const requestId = randomUUID();
    res.locals.requestId = requestId;
    res.set('X-Request-ID', requestId);
    const start = performance.now();
    if (logRequests) res.once('finish', () => {
      // Nunca registrar URL, query, cuerpos, cabeceras, IP, correos o tokens.
      logger(JSON.stringify({ event: 'http_request', requestId, method: req.method,
        route: req.route?.path ?? 'unmatched', status: res.statusCode,
        durationMs: Math.round(performance.now() - start) }));
    });
    next();
  };
}
