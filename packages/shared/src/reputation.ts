import { z } from 'zod';
import { objectIdSchema } from './auth.js';

export const reviewCommentSchema = z.string().trim().max(300)
  .refine(value => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value),
    'El comentario no admite caracteres de control, salvo tabulaciones y saltos de línea.');
export const createReviewSchema = z.strictObject({
  rating: z.number().int().min(1).max(5),
  comment: reviewCommentSchema.optional(),
});
export const REPORT_REASONS = ['spam', 'fraude', 'contenido_inapropiado', 'otro'] as const;
export const createReportSchema = z.strictObject({ reason: z.enum(REPORT_REASONS) });
export const reputationIdParamsSchema = z.strictObject({ id: objectIdSchema });
export const reputationEmptyQuerySchema = z.strictObject({});
export const reviewsQuerySchema = z.strictObject({
  limit: z.string().regex(/^[0-9]{1,2}$/).transform(Number).pipe(z.number().int().min(1).max(50)).default(20),
  before: objectIdSchema.optional(),
});
const reviewUserSchema = z.strictObject({ id: objectIdSchema, name: z.string() });
export const publicReviewSchema = z.strictObject({
  id: objectIdSchema, targetId: objectIdSchema, author: reviewUserSchema,
  rating: z.number().int().min(1).max(5), comment: reviewCommentSchema.nullable(),
  createdAt: z.iso.datetime(),
});
export const reviewResponseSchema = z.strictObject({ review: publicReviewSchema });
export const reviewsResponseSchema = z.strictObject({
  user: reviewUserSchema,
  summary: z.strictObject({ count: z.number().int().nonnegative(), averageRating: z.number().min(1).max(5).nullable() }),
  items: z.array(publicReviewSchema), nextBefore: objectIdSchema.nullable(),
});
export const REPORT_RECEIVED_MESSAGE = 'Reporte recibido.';
export const reportResponseSchema = z.strictObject({ message: z.literal(REPORT_RECEIVED_MESSAGE) });
export type CreateReview = z.infer<typeof createReviewSchema>;
export type CreateReport = z.infer<typeof createReportSchema>;
export type ReviewsQuery = z.infer<typeof reviewsQuerySchema>;
export type PublicReview = z.infer<typeof publicReviewSchema>;
