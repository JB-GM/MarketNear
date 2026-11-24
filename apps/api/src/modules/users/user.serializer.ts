import { publicUserSchema, type PublicUser } from '@marketnear/shared';
import type { Types } from 'mongoose';

export function serializeUser(user: {
  _id: Types.ObjectId; email: string; emailVerified: boolean;
  name?: string | null; zoneId?: Types.ObjectId | null; createdAt: Date;
}): PublicUser {
  return publicUserSchema.parse({
    id: user._id.toString(), email: user.email, emailVerified: user.emailVerified,
    name: user.name ?? null, zoneId: user.zoneId?.toString() ?? null,
    createdAt: user.createdAt.toISOString(),
  });
}

