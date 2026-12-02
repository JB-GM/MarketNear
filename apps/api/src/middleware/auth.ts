import jwt from 'jsonwebtoken';
import type { RequestHandler } from 'express';
import { objectIdSchema } from '@marketnear/shared';
import type { Models } from '../config/database.js';
import type { Env } from '../config/env.js';
import { unauthorized } from './error.js';
import { serializeUser } from '../modules/users/user.serializer.js';

export function requireAuth(models: Models, config: Env, now: () => number): RequestHandler {
  return async (req, res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ') || header.split(' ').length !== 2) throw unauthorized();
    let sub: string;
    let sessionVersion: number;
    try {
      const payload = jwt.verify(header.slice(7), Buffer.from(config.JWT_SECRET, 'hex'), {
        algorithms: ['HS256'], issuer: 'marketnear-api', audience: 'marketnear-clients',
        clockTimestamp: Math.floor(now() / 1000),
      });
      if (typeof payload === 'string' || typeof payload.exp !== 'number' ||
          !objectIdSchema.safeParse(payload.sub).success) throw unauthorized();
      sub = payload.sub!;
      if (payload.sv !== undefined && (!Number.isInteger(payload.sv) || payload.sv < 0)) throw unauthorized();
      sessionVersion = payload.sv ?? 0;
    } catch { throw unauthorized(); }
    const user = await models.User.findById(sub).lean();
    if (!user || !user.emailVerified || (user.sessionVersion ?? 0) !== sessionVersion) throw unauthorized();
    res.locals.user = serializeUser(user);
    next();
  };
}

