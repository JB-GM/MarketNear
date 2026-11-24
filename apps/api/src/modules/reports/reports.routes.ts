import { Router, type RequestHandler } from 'express';
import { createReportSchema, reputationEmptyQuerySchema } from '@marketnear/shared';
import { validateBody } from '../../middleware/validate.js';
import { reputationId, reputationQuery } from '../../middleware/reputation-validation.js';
import type { ReputationLimits } from '../../middleware/reputation-rate-limit.js';
import type { ReportsService } from './reports.service.js';
import { reportsController } from './reports.controller.js';
export function reportsRoutes(auth: RequestHandler, service: ReportsService, limits: ReputationLimits) {
  const router = Router();
  router.post('/listings/:id/reports', auth, limits.writeIp, limits.reportUser, reputationId,
    reputationQuery(reputationEmptyQuerySchema), validateBody(createReportSchema), reportsController(service));
  return router;
}
