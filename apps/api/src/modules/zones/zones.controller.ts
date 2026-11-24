import type { RequestHandler } from 'express';
import { zonesQuerySchema, zonesResponseSchema } from '@marketnear/shared';
import type { Models } from '../../config/database.js';
import { AppError } from '../../middleware/error.js';
import { listZones } from './zones.service.js';

export function zonesController(models: Models): RequestHandler {
  return async (req, res) => {
    if (!zonesQuerySchema.safeParse(req.query).success) {
      throw new AppError(400, 'INVALID_INPUT', 'Entrada inválida.');
    }
    res.json(zonesResponseSchema.parse({ zones: await listZones(models) }));
  };
}

