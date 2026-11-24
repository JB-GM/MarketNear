import type { RequestHandler } from 'express';
import { reportResponseSchema, REPORT_RECEIVED_MESSAGE, type PublicUser, type CreateReport } from '@marketnear/shared';
import type { ReportsService } from './reports.service.js';
export function reportsController(service: ReportsService): RequestHandler {
  return async (req, res) => {
    const result = await service.create(res.locals.user as PublicUser, res.locals.reputationId as string, req.body as CreateReport);
    res.status(result.created ? 201 : 200).json(reportResponseSchema.parse({ message: REPORT_RECEIVED_MESSAGE }));
  };
}
