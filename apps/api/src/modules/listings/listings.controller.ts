import type { RequestHandler, Response } from 'express';
import {
  listingResponseSchema, listingFeedResponseSchema, MAX_LISTING_IMAGES, type PublicUser, type ListingQuery,
} from '@marketnear/shared';
import { AppError } from '../../middleware/error.js';
import type { ListingsService } from './listings.service.js';
import type { ImageStorage } from './image-storage.js';

export function listingsController(service: ListingsService, storage: ImageStorage) {
  const identity = (res: Response) => res.locals.user as PublicUser;
  const id = (res: Response) => res.locals.listingId as string;
  const get: RequestHandler = async (_req, res) => {
    res.json(listingResponseSchema.parse({ listing: await service.get(identity(res), id(res)) }));
  };
  const list: RequestHandler = async (_req, res) => {
    res.json(listingFeedResponseSchema.parse(await service.list(identity(res), res.locals.listingQuery as ListingQuery)));
  };
  const create: RequestHandler = async (req, res) => {
    res.status(201).json(listingResponseSchema.parse({ listing: await service.create(identity(res), req.body) }));
  };
  const update: RequestHandler = async (req, res) => {
    res.json(listingResponseSchema.parse({ listing: await service.update(identity(res), id(res), req.body) }));
  };
  const remove: RequestHandler = async (_req, res) => {
    await service.remove(identity(res), id(res));
    res.status(204).end();
  };
  const upload: RequestHandler = async (req, res) => {
    const user = identity(res);
    const row = await service.owned(user, id(res));
    if (row.status !== 'activa') throw new AppError(409, 'LISTING_CLOSED', 'La publicación está cerrada.');
    if (row.images.length >= MAX_LISTING_IMAGES) throw new AppError(409, 'IMAGE_LIMIT', 'Cada publicación admite como máximo tres imágenes.');
    const images = await storage.ingest(req, res);
    let committed = false;
    try {
      const updated = await service.appendImages(user, row, images);
      committed = true;
      const listing = await service.present(updated, user);
      res.status(201).json(listingResponseSchema.parse({ listing }));
    } finally {
      if (!committed) await storage.removePublished(images);
    }
  };
  return { get, list, create, update, remove, upload };
}

