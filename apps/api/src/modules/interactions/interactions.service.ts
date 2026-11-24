import { Types } from 'mongoose';
import { publicInteractionSchema, type PublicUser, type PublicInteraction, type InteractionsQuery } from '@marketnear/shared';
import type { Models } from '../../config/database.js';
import { AppError } from '../../middleware/error.js';
import { requireCompleteProfile } from '../listings/listings.service.js';
import type { InteractionRecord } from './interaction.model.js';

const notFound = () => new AppError(404, 'INTERACTION_NOT_FOUND', 'Interacción no disponible.');
export class InteractionsService {
  constructor(private readonly models: Models, private readonly now: () => number) {}
  async participant(user: PublicUser, id: string): Promise<InteractionRecord> {
    const row = await this.models.Interaction.findOne({
      _id: id, $or: [{ buyerId: user.id }, { sellerId: user.id }],
    }).lean();
    if (!row) throw notFound();
    return row;
  }
  private async serialize(rows: InteractionRecord[], user: PublicUser): Promise<PublicInteraction[]> {
    const listings = await this.models.Listing.find({ _id: { $in: rows.map(row => row.listingId) } })
      .select({ _id: 1, title: 1, status: 1, deletedAt: 1 }).lean();
    const byId = new Map(listings.map(row => [row._id.toString(), row]));
    const counterpartId = (row: InteractionRecord) => row.buyerId.toString() === user.id ? row.sellerId : row.buyerId;
    const users = await this.models.User.find({ _id: { $in: rows.map(counterpartId) } }).select({ _id: 1, name: 1 }).lean();
    const names = new Map(users.map(person => [person._id.toString(), person.name ?? 'Usuario']));
    return rows.map(row => {
      const listing = byId.get(row.listingId.toString());
      const available = Boolean(listing && !listing.deletedAt);
      const otherId = counterpartId(row).toString();
      return publicInteractionSchema.parse({
        id: row._id.toString(), listingId: row.listingId.toString(),
        buyerId: row.buyerId.toString(), sellerId: row.sellerId.toString(),
        status: row.status, createdAt: row.createdAt.toISOString(),
        completedAt: row.completedAt?.toISOString() ?? null,
        listingTitle: available ? listing!.title : 'Publicación no disponible',
        listingAvailable: available,
        counterpart: { id: otherId, name: names.get(otherId) ?? 'Usuario' },
      });
    });
  }
  async start(user: PublicUser, listingId: string) {
    const key = { listingId, buyerId: user.id };
    const existing = await this.models.Interaction.findOne(key).lean();
    if (existing) return { created: false, interaction: (await this.serialize([existing], user))[0]! };
    requireCompleteProfile(user);
    if (!(await this.models.Zone.exists({ _id: user.zoneId }))) {
      throw new AppError(403, 'PROFILE_REQUIRED', 'Elige una zona disponible en tu perfil.');
    }
    const listing = await this.models.Listing.findOne({ _id: listingId, deletedAt: null }).select({ sellerId: 1, status: 1 }).lean();
    if (!listing) throw new AppError(404, 'LISTING_NOT_FOUND', 'Publicación no disponible.');
    if (listing.sellerId.toString() === user.id) throw new AppError(400, 'SELF_INTERACTION', 'No puedes contactar tu propia publicación.');
    if (listing.status !== 'activa') throw new AppError(409, 'LISTING_CLOSED', 'La publicación está cerrada.');
    // Punto de aceptación atómico respecto al cierre/retiro y a sus escrituras CAS.
    const accepted = await this.models.Listing.updateOne(
      { _id: listing._id, sellerId: listing.sellerId, status: 'activa', deletedAt: null },
      { $inc: { version: 1 } },
    );
    if (accepted.modifiedCount !== 1) throw new AppError(409, 'LISTING_CLOSED', 'La publicación ya no acepta nuevos contactos.');
    try {
      const result = await this.models.Interaction.findOneAndUpdate(key, {
        $setOnInsert: { ...key, sellerId: listing.sellerId, status: 'abierta', createdAt: new Date(this.now()), completedAt: null },
      }, { upsert: true, returnDocument: 'after', includeResultMetadata: true, runValidators: true });
      if (!result.value) throw notFound();
      return {
        created: Boolean(result.lastErrorObject?.upserted),
        interaction: (await this.serialize([result.value], user))[0]!,
      };
    } catch (error) {
      if (typeof error !== 'object' || error === null || !('code' in error) || error.code !== 11000) throw error;
      const winner = await this.models.Interaction.findOne(key).lean();
      if (!winner) throw error;
      return { created: false, interaction: (await this.serialize([winner], user))[0]! };
    }
  }
  async list(user: PublicUser, query: InteractionsQuery) {
    const rows = await this.models.Interaction.find({
      $or: [{ buyerId: user.id }, { sellerId: user.id }],
      ...(query.before ? { _id: { $lt: new Types.ObjectId(query.before) } } : {}),
    }).sort({ _id: -1 }).limit(query.limit + 1).lean();
    const hasMore = rows.length > query.limit;
    const page = rows.slice(0, query.limit);
    return {
      items: await this.serialize(page, user),
      nextBefore: hasMore ? page.at(-1)!._id.toString() : null,
    };
  }
  async complete(user: PublicUser, id: string) {
    const row = await this.participant(user, id);
    if (row.sellerId.toString() !== user.id) throw new AppError(403, 'FORBIDDEN', 'Solo el vendedor puede completar la interacción.');
    const updated = row.status === 'completada' ? row : await this.models.Interaction.findOneAndUpdate(
      { _id: row._id, sellerId: user.id, status: 'abierta' },
      { $set: { status: 'completada', completedAt: new Date(this.now()) } },
      { returnDocument: 'after', runValidators: true },
    ).lean();
    return (await this.serialize([updated ?? await this.participant(user, id)], user))[0]!;
  }
}

