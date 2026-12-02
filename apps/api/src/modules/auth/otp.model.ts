import { Schema } from 'mongoose';
export const otpSchema = new Schema({
  email: { type: String, required: true, maxlength: 254, unique: true },
  codeHash: { type: String, required: true, match: /^[a-f0-9]{64}$/ },
  generation: { type: String, required: true },
  purpose: { type: String, enum: ['verify-email', 'reset-password'], required: true },
  pendingPasswordHash: { type: String, default: null, select: false },
  credentialHash: { type: String, default: null, select: false },
  version: { type: Number, required: true, default: 0, min: 0, validate: Number.isInteger },
  expiresAt: { type: Date, required: true },
  attempts: { type: Number, required: true, default: 0, min: 0, max: 5, validate: Number.isInteger },
}, { versionKey: false, strict: 'throw' });
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

