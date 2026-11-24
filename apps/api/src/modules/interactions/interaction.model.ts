import { Schema, type InferSchemaType, type Types } from 'mongoose';
export const interactionSchema = new Schema({
  listingId: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: 'Listing' },
  buyerId: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: 'User' },
  sellerId: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: 'User' },
  status: { type: String, enum: ['abierta', 'completada'], default: 'abierta', required: true },
  createdAt: { type: Date, required: true, immutable: true, default: Date.now },
  completedAt: { type: Date, default: null },
}, { versionKey: false, strict: 'throw' });
interactionSchema.index({ listingId: 1, buyerId: 1 }, { unique: true });
interactionSchema.index({ buyerId: 1, _id: -1 });
interactionSchema.index({ sellerId: 1, _id: -1 });
export type InteractionRecord = InferSchemaType<typeof interactionSchema> & { _id: Types.ObjectId };

