import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { parseEnv } from '../config/env.js';
import { assertRequiredIndexes, connectDatabase, prepareCollections } from '../config/database.js';
import { preparationFailure, type PreparationStep } from '../config/preparation-diagnostics.js';
import { seedZones } from '../modules/zones/zones.seed.js';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });
let step: PreparationStep = 'config';
async function main() {
  const config = parseEnv(process.env);
  console.log('Configuración de preparación aprobada. No se muestran secretos.');
  step = 'connect';
  const database = await connectDatabase(config.MONGODB_URI, 'connect');
  try {
    console.log('Conexión a MongoDB aprobada.');
    step = 'prepare';
    await prepareCollections(database.models);
    step = 'verify';
    await assertRequiredIndexes(database.models);
    step = 'seed';
    await seedZones(database.models);
    console.log('MongoDB preparado: índices verificados y catálogo inicial disponible.');
  } finally { await database.connection.close(); }
}
main().catch(error => { console.error(preparationFailure(error, step)); process.exitCode = 1; });
