import { Schema, type InferSchemaType, type Types } from 'mongoose';
import { messageTextSchema } from '@marketnear/shared';
export const messageSchema = new Schema({
  interactionId: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: 'Interaction' },
  senderId: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: 'User' },
  text: {
    type: String, default: null, select: false,
    validate: (value: string | null) => value === null || messageTextSchema.safeParse(value).success,
  },
  deletedAt: { type: Date, default: null },
  createdAt: { type: Date, required: true, immutable: true },
  updatedAt: { type: Date, required: true },
}, { versionKey: false, strict: 'throw' });
messageSchema.index({ interactionId: 1, updatedAt: 1, _id: 1 });
export type MessageRecord = InferSchemaType<typeof messageSchema> & { _id: Types.ObjectId };

