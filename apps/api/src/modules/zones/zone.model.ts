import { Schema } from 'mongoose';

const pointSchema = new Schema({
  type: { type: String, required: true, enum: ['Point'] },
  coordinates: {
    type: [Number], required: true, default: undefined,
    validate: {
      validator: (values: number[]) => Array.isArray(values) && values.length === 2 &&
        values.every(Number.isFinite) && values[0]! >= -180 && values[0]! <= 180 &&
        values[1]! >= -90 && values[1]! <= 90,
      message: 'Centro geográfico inválido.',
    },
  },
}, { _id: false, strict: 'throw' });

export const zoneSchema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  municipality: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  center: { type: pointSchema, required: true, select: false },
}, { versionKey: false, strict: 'throw' });
zoneSchema.index({ center: '2dsphere' });
zoneSchema.index({ municipality: 1, name: 1 }, { unique: true });

