import { Schema } from 'mongoose';
import { REPORT_REASONS } from '@marketnear/shared';
export const reportSchema = new Schema({
  listingId: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: 'Listing' },
  reporterId: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: 'User' },
  reason: { type: String, enum: REPORT_REASONS, required: true, immutable: true },
  createdAt: { type: Date, required: true, immutable: true, default: Date.now },
}, { versionKey: false, strict: 'throw' });
reportSchema.index({ listingId: 1, reporterId: 1 }, { unique: true });
