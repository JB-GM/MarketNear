import { Schema } from 'mongoose';
import { profileNameSchema } from '@marketnear/shared';
export const userSchema = new Schema({
  email: { type: String, required: true, maxlength: 254, unique: true },
  emailVerified: { type: Boolean, required: true, default: false },
  passwordHash: { type: String, default: null, select: false },
  sessionVersion: { type: Number, default: 0, min: 0, validate: Number.isInteger },
  name: {
    type: String, default: null, trim: true, minlength: 2, maxlength: 80,
    validate: (name: string | null) => name === null || profileNameSchema.safeParse(name).success,
  },
  zoneId: { type: Schema.Types.ObjectId, ref: 'Zone', default: null },
  createdAt: { type: Date, default: Date.now, immutable: true },
}, { versionKey: false, strict: 'throw' });

