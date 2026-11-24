import type { Models } from '../../config/database.js';

export async function findOrCreateVerifiedUser(models: Models, email: string, now: number) {
  try {
    return await models.User.findOneAndUpdate(
      { email }, { $set: { emailVerified: true }, $setOnInsert: { createdAt: new Date(now) } },
      { upsert: true, returnDocument: 'after', runValidators: true },
    ).orFail();
  } catch (error) {
    if (typeof error !== 'object' || error === null || !('code' in error) || error.code !== 11000) throw error;
    return models.User.findOneAndUpdate({ email }, { $set: { emailVerified: true } },
      { returnDocument: 'after', runValidators: true }).orFail();
  }
}
