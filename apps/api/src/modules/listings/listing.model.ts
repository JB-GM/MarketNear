import { Schema, type InferSchemaType, type Types } from 'mongoose';
import { CATEGORIES, LISTING_TYPES, MAX_LISTING_IMAGES, imagePathSchema } from '@marketnear/shared';
export const listingSchema = new Schema({
  sellerId: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: 'User' },
  type: { type: String, required: true, enum: LISTING_TYPES },
  category: { type: String, required: true, enum: CATEGORIES },
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 80 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
  price: { type: Number, default: null, min: 0, validate: (v: number | null) => v === null || Number.isFinite(v) },
  images: {
    type: [String], default: [],
    validate: (v: string[]) => v.length <= MAX_LISTING_IMAGES && new Set(v).size === v.length && v.every(x => imagePathSchema.safeParse(x).success),
  },
  zoneId: { type: Schema.Types.ObjectId, required: true, ref: 'Zone' },
  status: { type: String, enum: ['activa', 'cerrada'], default: 'activa', required: true },
  createdAt: { type: Date, default: Date.now, immutable: true, required: true },
  version: { type: Number, default: 0, required: true, min: 0, validate: Number.isInteger },
  deletedAt: { type: Date, default: null, select: false },
}, { versionKey: false, strict: 'throw' });
listingSchema.index({ status: 1, createdAt: -1, _id: -1 });
listingSchema.index({ sellerId: 1, createdAt: -1, _id: -1 }, {
  name: 'seller_visible_recent', partialFilterExpression: { deletedAt: null },
});
listingSchema.index({ status: 1, category: 1, createdAt: -1, _id: -1 }, {
  name: 'category_visible_recent', partialFilterExpression: { deletedAt: null },
});
export type ListingRecord = InferSchemaType<typeof listingSchema> & { _id: Types.ObjectId };

