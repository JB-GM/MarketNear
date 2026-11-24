import mongoose, { type Connection } from 'mongoose';
import { userSchema } from '../modules/users/user.model.js';
import { otpSchema } from '../modules/auth/otp.model.js';
import { zoneSchema } from '../modules/zones/zone.model.js';
import { listingSchema } from '../modules/listings/listing.model.js';
import { interactionSchema } from '../modules/interactions/interaction.model.js';
import { messageSchema } from '../modules/messages/message.model.js';
import { reviewSchema } from '../modules/reviews/review.model.js';
import { reportSchema } from '../modules/reports/report.model.js';

export function createModels(connection: Connection) {
  return {
    User: connection.model('User', userSchema), Otp: connection.model('Otp', otpSchema),
    Zone: connection.model('Zone', zoneSchema),
    Listing: connection.model('Listing', listingSchema),
    Interaction: connection.model('Interaction', interactionSchema),
    Message: connection.model('Message', messageSchema),
    Review: connection.model('Review', reviewSchema),
    Report: connection.model('Report', reportSchema),
  };
}
export type Models = ReturnType<typeof createModels>;
export async function prepareCollections(models: Models) {
  for (const model of Object.values(models)) {
    await model.createCollection();
    await model.createIndexes();
  }
}

export async function assertRequiredIndexes(models: Models) {
  const missing: string[] = [];
  for (const model of Object.values(models)) {
    const { toCreate } = await model.diffIndexes();
    if (toCreate.length) missing.push(model.collection.name);
  }
  if (missing.length) {
    throw new Error('Faltan índices en: ' + missing.join(', ') + '. Ejecuta npm run db:prepare.');
  }
}

export async function pingDatabase(connection: Connection) {
  if (connection.readyState !== 1 || !connection.db) throw new Error('MongoDB no disponible.');
  await connection.db.command({ ping: 1 }, { timeoutMS: 1500 });
}

export async function connectDatabase(uri: string, mode: 'prepare' | 'verify' | 'connect' = 'prepare') {
  const connection = mongoose.createConnection(uri, {
    serverSelectionTimeoutMS: 5000, maxPoolSize: 10, bufferCommands: false,
    autoCreate: false, autoIndex: false,
  });
  try {
    await connection.asPromise();
    const models = createModels(connection);
    if (mode === 'prepare') await prepareCollections(models);
    if (mode === 'verify') await assertRequiredIndexes(models);
    return { connection, models };
  } catch (error) {
    await connection.close();
    throw error;
  }
}

