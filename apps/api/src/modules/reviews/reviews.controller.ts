import type { RequestHandler } from 'express';
import { reviewResponseSchema, reviewsResponseSchema, type PublicUser, type CreateReview, type ReviewsQuery } from '@marketnear/shared';
import type { ReviewsService } from './reviews.service.js';
export function reviewsController(service: ReviewsService) {
  const create: RequestHandler = async (req, res) => {
    const result = await service.create(res.locals.user as PublicUser, res.locals.reputationId as string, req.body as CreateReview);
    res.status(result.created ? 201 : 200).json(reviewResponseSchema.parse({ review: result.review }));
  };
  const received: RequestHandler = async (_req, res) => {
    res.json(reviewsResponseSchema.parse(await service.received(res.locals.reputationId as string, res.locals.reputationQuery as ReviewsQuery)));
  };
  return { create, received };
}
