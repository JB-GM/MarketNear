import { z } from 'zod';
import { objectIdSchema } from './auth.js';

export const profileNameSchema = z.string().trim().min(2).max(80)
  .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'El nombre no admite caracteres de control.');
export const profileSchema = z.strictObject({ name: profileNameSchema, zoneId: objectIdSchema });
export const updateProfileSchema = profileSchema.partial()
  .refine(value => value.name !== undefined || value.zoneId !== undefined, 'Envía al menos un campo.');
export type Profile = z.infer<typeof profileSchema>;
export type UpdateProfile = z.infer<typeof updateProfileSchema>;
