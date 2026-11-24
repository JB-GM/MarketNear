import { Router, type RequestHandler } from 'express';
import { createListingSchema, updateListingSchema, listingQuerySchema, listingIdParamsSchema, type PublicUser } from '@marketnear/shared';
import { AppError } from '../../middleware/error.js';
import { validateBody } from '../../middleware/validate.js';
import { requireCompleteProfile, type ListingsService } from './listings.service.js';
import { listingsController } from './listings.controller.js';
import type { ImageStorage } from './image-storage.js';

export function listingsRoutes(auth: RequestHandler, service: ListingsService, storage: ImageStorage) {
  const router = Router();
  router.use(auth, (_req, res, next) => { requireCompleteProfile(res.locals.user as PublicUser); next(); });
  const validId: RequestHandler = (req, res, next) => {
    const parsed = listingIdParamsSchema.safeParse(req.params);
    if (!parsed.success) throw new AppError(400, 'INVALID_INPUT', 'Identificador inválido.');
    res.locals.listingId = parsed.data.id; next();
  };
  const query: RequestHandler = (req, res, next) => {
    const parsed = listingQuerySchema.safeParse(req.query);
    if (!parsed.success) throw new AppError(400, 'INVALID_INPUT', 'Filtros inválidos.');
    res.locals.listingQuery = parsed.data; next();
  };
  const controller = listingsController(service, storage);
  router.get('/', query, controller.list);
  router.post('/', validateBody(createListingSchema), controller.create);
  router.get('/:id', validId, controller.get);
  router.patch('/:id', validId, validateBody(updateListingSchema), controller.update);
  router.delete('/:id', validId, controller.remove);
  router.post('/:id/images', validId, controller.upload);
  return router;
}

