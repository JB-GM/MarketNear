import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { parseEnv } from '../config/env.js';
import { connectDatabase } from '../config/database.js';
import { seedZones } from '../modules/zones/zones.seed.js';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });
async function main() {
  const config = parseEnv(process.env);
  const database = await connectDatabase(config.MONGODB_URI);
  try {
    await seedZones(database.models);
    console.log('Zonas iniciales disponibles; IDs y centros existentes conservados.');
  } finally { await database.connection.close(); }
}
main().catch(() => {
  console.error('No se pudieron preparar las zonas. Revisar configuración y MongoDB.');
  process.exitCode = 1;
});

