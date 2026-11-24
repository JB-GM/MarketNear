import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { parseEnv } from '../config/env.js';
import { assertRequiredIndexes, connectDatabase } from '../config/database.js';
import { seedZones } from '../modules/zones/zones.seed.js';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

async function main() {
  const config = parseEnv(process.env);
  const database = await connectDatabase(config.MONGODB_URI, 'prepare');
  try {
    await assertRequiredIndexes(database.models);
    await seedZones(database.models);
    console.log('MongoDB preparado: índices verificados y catálogo inicial disponible.');
  } finally {
    await database.connection.close();
  }
}

main().catch(() => {
  console.error('No se pudo preparar MongoDB. Revisa la configuración, los permisos y posibles conflictos de índices o duplicados.');
  process.exitCode = 1;
});
