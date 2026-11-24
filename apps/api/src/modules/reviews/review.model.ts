import { Schema, type InferSchemaType, type Types } from 'mongoose';
import { reviewCommentSchema } from '@marketnear/shared';
export const reviewSchema = new Schema({
  interactionId: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: 'Interaction' },
  authorId: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: 'User' },
  targetId: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: 'User' },
  rating: { type: Number, required: true, immutable: true, min: 1, max: 5, validate: Number.isInteger },
  comment: { type: String, default: null, immutable: true,
    validate: (value: unknown) => value === null || reviewCommentSchema.safeParse(value).success },
  createdAt: { type: Date, required: true, immutable: true, default: Date.now },
}, { versionKey: false, strict: 'throw' });
reviewSchema.index({ interactionId: 1, authorId: 1 }, { unique: true });
reviewSchema.index({ targetId: 1, _id: -1 });
export type ReviewRecord = InferSchemaType<typeof reviewSchema> & { _id: Types.ObjectId };
