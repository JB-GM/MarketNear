import type { PublicUser, CreateReport } from '@marketnear/shared';
import type { Models } from '../../config/database.js';
import { AppError } from '../../middleware/error.js';
export class ReportsService {
  constructor(private readonly models: Models, private readonly now: () => number) {}
  async create(user: PublicUser, listingId: string, input: CreateReport) {
    const key = { listingId, reporterId: user.id };
    if (await this.models.Report.exists(key)) return { created: false };
    const listing = await this.models.Listing.findOne({ _id: listingId, deletedAt: null }).select({ sellerId: 1 }).lean();
    if (!listing) throw new AppError(404, 'LISTING_NOT_FOUND', 'Publicación no disponible.');
    if (listing.sellerId.toString() === user.id) throw new AppError(400, 'SELF_REPORT', 'No puedes reportar tu propia publicación.');
    try {
      const result = await this.models.Report.findOneAndUpdate(key, {
        $setOnInsert: { ...key, reason: input.reason, createdAt: new Date(this.now()) },
      }, { upsert: true, returnDocument: 'after', includeResultMetadata: true, runValidators: true });
      if (!result.value) throw new AppError(500, 'INTERNAL_ERROR', 'Error interno del servicio.');
      return { created: Boolean(result.lastErrorObject?.upserted) };
    } catch (error) {
      if (typeof error !== 'object' || error === null || !('code' in error) || error.code !== 11000) throw error;
      if (!(await this.models.Report.exists(key))) throw error;
      return { created: false };
    }
  }
}
