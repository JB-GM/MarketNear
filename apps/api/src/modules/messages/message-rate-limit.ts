import { rateLimit } from 'express-rate-limit';
import type { PublicUser } from '@marketnear/shared';
import { ClockStore } from '../../middleware/rate-limit-store.js';

export function createMessageLimits(now: () => number) {
  const stores: ClockStore[] = [];
  const make = (limit: number, byUser = false) => {
    const store = new ClockStore(now); stores.push(store);
    return rateLimit({
      limit, windowMs: 60_000, store, standardHeaders: 'draft-8', legacyHeaders: false,
      validate: { xForwardedForHeader: false },
      ...(byUser ? { keyGenerator: (_req, res) => (res.locals.user as PublicUser).id } : {}),
      handler: (_req, res) => res.status(429).json({
        error: { code: 'RATE_LIMITED', message: 'Demasiadas solicitudes. Intenta más tarde.' },
      }),
    });
  };
  return {
    initiate: make(20, true), sendIp: make(90), sendUser: make(30, true),
    deleteUser: make(60, true), readIp: make(300), readUser: make(120, true),
    close: () => stores.forEach(store => store.shutdown()),
  };
}

