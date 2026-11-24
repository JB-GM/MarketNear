import { Router, type RequestHandler } from 'express';
import { updateProfileSchema } from '@marketnear/shared';
import type { Models } from '../../config/database.js';
import { validateBody } from '../../middleware/validate.js';
import { getMe, patchMe } from './me.controller.js';
export function meRoutes(auth: RequestHandler, models: Models) {
  const router = Router();
  router.get('/', auth, getMe);
  router.patch('/', auth, validateBody(updateProfileSchema), patchMe(models));
  return router;
}

