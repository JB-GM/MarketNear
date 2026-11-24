import type { RequestHandler } from 'express';
import { meResponseSchema, type PublicUser } from '@marketnear/shared';
import type { Models } from '../../config/database.js';
import { updateOwnProfile } from './profile.service.js';
export const getMe: RequestHandler = (_req, res) => {
  res.json(meResponseSchema.parse({ user: res.locals.user }));
};
export function patchMe(models: Models): RequestHandler {
  return async (req, res) => {
    const identity = res.locals.user as PublicUser;
    const user = await updateOwnProfile(models, identity.id, req.body);
    res.json(meResponseSchema.parse({ user }));
  };
}

