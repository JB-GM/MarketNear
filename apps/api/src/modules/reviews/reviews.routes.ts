import { Router, type RequestHandler } from 'express';
import { createReviewSchema, reviewsQuerySchema, reputationEmptyQuerySchema } from '@marketnear/shared';
import { validateBody } from '../../middleware/validate.js';
import { reputationId, reputationQuery } from '../../middleware/reputation-validation.js';
import type { ReputationLimits } from '../../middleware/reputation-rate-limit.js';
import type { ReviewsService } from './reviews.service.js';
import { reviewsController } from './reviews.controller.js';
export function reviewsRoutes(auth: RequestHandler, service: ReviewsService, limits: ReputationLimits) {
  const router = Router();
  const controller = reviewsController(service);
  router.post('/interactions/:id/reviews', auth, limits.writeIp, limits.reviewUser, reputationId,
    reputationQuery(reputationEmptyQuerySchema), validateBody(createReviewSchema), controller.create);
  router.get('/users/:id/reviews', auth, limits.readIp, limits.readUser, reputationId,
    reputationQuery(reviewsQuerySchema), controller.received);
  return router;
}
