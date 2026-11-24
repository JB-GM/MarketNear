import { profileSchema, updateProfileSchema, type UpdateProfile, type PublicUser } from '@marketnear/shared';
import type { Models } from '../../config/database.js';
import { AppError, unauthorized } from '../../middleware/error.js';
import { serializeUser } from './user.serializer.js';

export async function updateOwnProfile(models: Models, userId: string, input: UpdateProfile): Promise<PublicUser> {
  const updates = updateProfileSchema.parse(input);
  const existing = await models.User.findById(userId).lean();
  if (!existing || !existing.emailVerified) throw unauthorized();
  const resulting = profileSchema.safeParse({
    name: updates.name ?? existing.name,
    zoneId: updates.zoneId ?? existing.zoneId?.toString(),
  });
  if (!resulting.success) {
    throw new AppError(400, 'PROFILE_INCOMPLETE', 'Completa tu nombre y elige una zona.');
  }
  if (!(await models.Zone.exists({ _id: resulting.data.zoneId }))) {
    throw new AppError(400, 'INVALID_ZONE', 'Elige una zona disponible.');
  }
  // Aplicar solo lo enviado evita perder un cambio concurrente del otro campo.
  const user = await models.User.findOneAndUpdate(
    { _id: userId, emailVerified: true }, { $set: updates },
    { returnDocument: 'after', runValidators: true },
  ).lean();
  if (!user) throw unauthorized();
  return serializeUser(user);
}

