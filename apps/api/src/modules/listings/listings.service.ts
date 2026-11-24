import { Types } from 'mongoose';
import {
  profileSchema, publicListingSchema, type PublicUser, type PublicListing,
  MAX_LISTING_IMAGES, type CreateListing, type UpdateListing, type ListingQuery, type DistanceBucket,
} from '@marketnear/shared';
import type { Models } from '../../config/database.js';
import { AppError } from '../../middleware/error.js';
import { haversineKm, bucketForKm } from './listing.distance.js';
import { cursorScope, encodeCursor, decodeCursor } from './listing.cursor.js';
import type { ListingRecord } from './listing.model.js';
import type { ImageStorage } from './image-storage.js';

const missing = () => new AppError(404, 'LISTING_NOT_FOUND', 'Publicación no disponible.');
const conflict = () => new AppError(409, 'WRITE_CONFLICT', 'La publicación cambió. Actualiza e intenta de nuevo.');
export function requireCompleteProfile(user: PublicUser): void {
  if (!profileSchema.safeParse({ name: user.name, zoneId: user.zoneId }).success) {
    throw new AppError(403, 'PROFILE_REQUIRED', 'Completa tu perfil y elige una zona.');
  }
}
function literalRegex(value: string): string {
  const meta = '\\^$.*+?()[]{}|';
  return Array.from(value).map(char => meta.includes(char) ? '\\' + char : char).join('');
}
export class ListingsService {
  constructor(
    private readonly models: Models, private readonly storage: ImageStorage,
    private readonly secret: string, private readonly now: () => number,
  ) {}
  private async context(user: PublicUser) {
    requireCompleteProfile(user);
    const zones = await this.models.Zone.find().select('+center').lean();
    const own = zones.find(zone => zone._id.toString() === user.zoneId);
    if (!own) throw new AppError(403, 'PROFILE_REQUIRED', 'Elige una zona disponible en tu perfil.');
    const byId = new Map(zones.map(zone => [zone._id.toString(), zone]));
    const buckets = new Map<string, DistanceBucket>(zones.map(zone => [
      zone._id.toString(), bucketForKm(haversineKm(own.center.coordinates, zone.center.coordinates),
        zone._id.toString() === user.zoneId),
    ]));
    return { byId, buckets };
  }
  private async serialize(rows: ListingRecord[], user: PublicUser): Promise<PublicListing[]> {
    const context = await this.context(user);
    const sellers = await this.models.User.find({ _id: { $in: rows.map(row => row.sellerId) } })
      .select({ _id: 1, name: 1 }).lean();
    const names = new Map(sellers.map(seller => [seller._id.toString(), seller.name ?? 'Usuario']));
    return rows.map(row => {
      const zone = context.byId.get(row.zoneId.toString());
      const distanceBucket = context.buckets.get(row.zoneId.toString());
      if (!zone || !distanceBucket) throw missing();
      return publicListingSchema.parse({
        id: row._id.toString(), sellerId: row.sellerId.toString(),
        sellerName: names.get(row.sellerId.toString()) ?? 'Usuario',
        type: row.type, category: row.category, title: row.title, description: row.description,
        price: row.price ?? null, images: row.images, zoneName: zone.name,
        distanceBucket, status: row.status, createdAt: row.createdAt.toISOString(),
      });
    });
  }
  async owned(user: PublicUser, id: string): Promise<ListingRecord> {
    requireCompleteProfile(user);
    const row = await this.models.Listing.findOne({ _id: id, deletedAt: null }).lean();
    if (!row) throw missing();
    if (row.sellerId.toString() !== user.id) throw new AppError(403, 'FORBIDDEN', 'Solo el dueño puede modificar esta publicación.');
    return row;
  }
  async get(user: PublicUser, id: string) {
    const row = await this.models.Listing.findOne({ _id: id, deletedAt: null }).lean();
    if (!row) throw missing();
    return (await this.serialize([row], user))[0]!;
  }
  async create(user: PublicUser, input: CreateListing) {
    const context = await this.context(user);
    const zoneId = (input.zoneId ?? user.zoneId!).toLowerCase();
    if (!context.byId.has(zoneId)) throw new AppError(400, 'INVALID_ZONE', 'Elige una zona disponible.');
    const row = await this.models.Listing.create({
      ...input, zoneId, sellerId: user.id, createdAt: new Date(this.now()),
    });
    return (await this.serialize([row.toObject()], user))[0]!;
  }
  async update(user: PublicUser, id: string, input: UpdateListing) {
    const row = await this.owned(user, id);
    if (input.zoneId && !(await this.models.Zone.exists({ _id: input.zoneId }))) {
      throw new AppError(400, 'INVALID_ZONE', 'Elige una zona disponible.');
    }
    if (input.images?.some(image => !row.images.includes(image))) {
      throw new AppError(400, 'INVALID_INPUT', 'Solo puedes conservar imágenes de esta publicación.');
    }
    const updated = await this.models.Listing.findOneAndUpdate(
      { _id: row._id, sellerId: user.id, version: row.version, deletedAt: null },
      { $set: input, $inc: { version: 1 } }, { returnDocument: 'after', runValidators: true },
    ).lean();
    if (!updated) throw conflict();
    if (input.images) await this.storage.removePublished(row.images.filter(image => !input.images!.includes(image)));
    return (await this.serialize([updated], user))[0]!;
  }
  async remove(user: PublicUser, id: string) {
    const row = await this.owned(user, id);
    const result = await this.models.Listing.updateOne(
      { _id: row._id, sellerId: user.id, version: row.version, deletedAt: null },
      { $set: { deletedAt: new Date(this.now()), status: 'cerrada', images: [] }, $inc: { version: 1 } },
    );
    if (result.modifiedCount !== 1) throw conflict();
    await this.storage.removePublished(row.images);
  }
  async appendImages(user: PublicUser, row: ListingRecord, images: string[]) {
    if (row.images.length + images.length > MAX_LISTING_IMAGES) throw new AppError(409, 'IMAGE_LIMIT', 'Cada publicación admite como máximo tres imágenes.');
    const updated = await this.models.Listing.findOneAndUpdate(
      { _id: row._id, sellerId: user.id, version: row.version, deletedAt: null, status: 'activa' },
      { $push: { images: { $each: images } }, $inc: { version: 1 } },
      { returnDocument: 'after', runValidators: true },
    ).lean();
    if (!updated) throw conflict();
    return updated;
  }
  async present(row: ListingRecord, user: PublicUser) {
    return (await this.serialize([row], user))[0]!;
  }
  async list(user: PublicUser, query: ListingQuery) {
    const context = await this.context(user);
    const scope = cursorScope({
      user: user.id, zone: user.zoneId, category: query.category ?? null,
      type: query.type ?? null, distance: query.distance ?? null, q: query.q ?? null,
      mine: query.mine, status: query.status ?? null,
    });
    const filter: Record<string, unknown> = {
      deletedAt: null,
      zoneId: { $in: [...context.byId.keys()].filter(id => !query.distance || context.buckets.get(id) === query.distance) },
    };
    if (query.mine) {
      filter.sellerId = user.id;
      if (query.status) filter.status = query.status;
    } else filter.status = 'activa';
    if (query.type) filter.type = query.type;
    if (query.category) filter.category = query.category;
    const conditions: Record<string, unknown>[] = [];
    if (query.q) conditions.push({ $or: [
      { title: { $regex: literalRegex(query.q), $options: 'i' } },
      { description: { $regex: literalRegex(query.q), $options: 'i' } },
    ] });
    if (query.cursor) {
      const cursor = decodeCursor(query.cursor, scope, this.secret);
      conditions.push({ $or: [
        { createdAt: { $lt: cursor.createdAt } },
        { createdAt: cursor.createdAt, _id: { $lt: new Types.ObjectId(cursor.id) } },
      ] });
    }
    if (conditions.length) filter.$and = conditions;
    const rows = await this.models.Listing.find(filter).sort({ createdAt: -1, _id: -1 }).limit(query.limit + 1).lean();
    const hasMore = rows.length > query.limit;
    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    return {
      items: await this.serialize(page, user),
      nextCursor: hasMore && last ? encodeCursor(last.createdAt, last._id.toString(), scope, this.secret) : null,
    };
  }
}

