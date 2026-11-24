import { Types } from 'mongoose';
import { publicReviewSchema, type PublicUser, type CreateReview, type ReviewsQuery } from '@marketnear/shared';
import type { Models } from '../../config/database.js';
import { AppError } from '../../middleware/error.js';
import type { InteractionsService } from '../interactions/interactions.service.js';
import type { ReviewRecord } from './review.model.js';

export class ReviewsService {
  constructor(private readonly models: Models, private readonly interactions: InteractionsService, private readonly now: () => number) {}
  private async serialize(rows: ReviewRecord[]) {
    const authors = await this.models.User.find({ _id: { $in: rows.map(row => row.authorId) } }).select({ name: 1 }).lean();
    const names = new Map(authors.map(author => [author._id.toString(), author.name ?? 'Usuario']));
    return rows.map(row => publicReviewSchema.parse({
      id: row._id.toString(), targetId: row.targetId.toString(),
      author: { id: row.authorId.toString(), name: names.get(row.authorId.toString()) ?? 'Usuario' },
      rating: row.rating, comment: row.comment ?? null, createdAt: row.createdAt.toISOString(),
    }));
  }
  async create(user: PublicUser, id: string, input: CreateReview) {
    const interaction = await this.interactions.participant(user, id);
    if (interaction.status !== 'completada') throw new AppError(409, 'INTERACTION_NOT_COMPLETED', 'Completa la interacción antes de reseñar.');
    const key = { interactionId: interaction._id, authorId: user.id };
    const comment = input.comment || null;
    const targetId = interaction.buyerId.toString() === user.id ? interaction.sellerId : interaction.buyerId;
    let row: ReviewRecord | null;
    let created = false;
    try {
      const result = await this.models.Review.findOneAndUpdate(key, {
        $setOnInsert: { ...key, targetId, rating: input.rating, comment, createdAt: new Date(this.now()) },
      }, { upsert: true, returnDocument: 'after', includeResultMetadata: true, runValidators: true });
      row = result.value;
      created = Boolean(result.lastErrorObject?.upserted);
    } catch (error) {
      if (typeof error !== 'object' || error === null || !('code' in error) || error.code !== 11000) throw error;
      row = await this.models.Review.findOne(key).lean();
      if (!row) throw error;
    }
    if (!row) throw new AppError(500, 'INTERNAL_ERROR', 'Error interno del servicio.');
    if (row.rating !== input.rating || (row.comment ?? null) !== comment) {
      throw new AppError(409, 'REVIEW_EXISTS', 'Ya dejaste una reseña para esta interacción.');
    }
    return { created, review: (await this.serialize([row]))[0]! };
  }
  async received(id: string, query: ReviewsQuery) {
    const user = await this.models.User.findById(id).select({ name: 1 }).lean();
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no disponible.');
    const targetId = new Types.ObjectId(id);
    const [rows, totals] = await Promise.all([
      this.models.Review.find({ targetId, ...(query.before ? { _id: { $lt: new Types.ObjectId(query.before) } } : {}) })
        .sort({ _id: -1 }).limit(query.limit + 1).lean(),
      this.models.Review.aggregate<{ count: number; averageRating: number }>([
        { $match: { targetId } }, { $group: { _id: null, count: { $sum: 1 }, averageRating: { $avg: '$rating' } } },
      ]),
    ]);
    const page = rows.slice(0, query.limit);
    const total = totals[0];
    return {
      user: { id: user._id.toString(), name: user.name ?? 'Usuario' },
      summary: { count: total?.count ?? 0, averageRating: total ? Math.round(total.averageRating * 100) / 100 : null },
      items: await this.serialize(page), nextBefore: rows.length > query.limit ? page.at(-1)!._id.toString() : null,
    };
  }
}
