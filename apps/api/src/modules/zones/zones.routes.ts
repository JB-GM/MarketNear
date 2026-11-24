import { Router } from 'express';
import type { Models } from '../../config/database.js';
import { zonesController } from './zones.controller.js';

export function zonesRoutes(models: Models) {
  const router = Router();
  router.get('/', zonesController(models));
  return router;
}

