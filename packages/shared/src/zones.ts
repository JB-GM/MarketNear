import { z } from 'zod';
import { objectIdSchema } from './auth.js';

export const publicZoneSchema = z.strictObject({
  id: objectIdSchema, name: z.string().min(2).max(100),
  municipality: z.string().min(2).max(100),
});
export const zonesResponseSchema = z.strictObject({ zones: z.array(publicZoneSchema) });
export const zonesQuerySchema = z.strictObject({});
export type PublicZone = z.infer<typeof publicZoneSchema>;
