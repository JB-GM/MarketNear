import { createHmac } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { ClockStore } from './rate-limit-store.js';
import type { RequestHandler } from 'express';

export function createAuthLimits(secret: string, now: () => number) {
  const stores: ClockStore[] = [];
  const make = (limit: number, windowMs: number, byEmail = false): RequestHandler => {
    const store = new ClockStore(now); stores.push(store);
    return rateLimit({
      limit, windowMs, store, standardHeaders: 'draft-8', legacyHeaders: false,
      // Proxy no confiable: la clave usa socket/IP real; no X-Forwarded-For.
      validate: { xForwardedForHeader: false },
      ...(byEmail ? { keyGenerator: (req) => createHmac('sha256', Buffer.from(secret, 'hex')).update(req.body.email as string).digest('hex') } : {}),
      handler: (_req, res) => res.status(429).json({
        error: { code: 'RATE_LIMITED', message: 'Demasiadas solicitudes. Intenta más tarde.' },
      }),
    });
  };
  const requestIp = make(10, 900_000);
  const requestEmail = make(5, 3_600_000, true);
  const cooldown = make(1, 60_000, true);
  const verifyIp = make(30, 900_000);
  const verifyEmail = make(20, 900_000, true);
  const loginIp = make(30, 900_000);
  const loginEmail = make(10, 900_000, true);
  return { requestIp, requestEmail, cooldown, verifyIp, verifyEmail, loginIp, loginEmail, close: () => stores.forEach(s => s.shutdown()) };
}


