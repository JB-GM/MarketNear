import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { parseEnv } from './config/env.js';
import { connectDatabase, pingDatabase } from './config/database.js';
import { createEmailSender } from './email/email-sender.js';
import { createApp } from './app.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });
async function main() {
  const config = parseEnv(process.env);
  const database = await connectDatabase(config.MONGODB_URI, config.NODE_ENV === 'production' ? 'verify' : 'prepare');
  const runtime = createApp({
    config, models: database.models, emailSender: createEmailSender(config),
    checkDatabase: () => pingDatabase(database.connection),
  });
  const server = runtime.app.listen(config.PORT, config.HOST, () => {
    console.log('MarketNear API disponible en http://' + config.HOST + ':' + config.PORT);
  });
  server.requestTimeout = 90_000;
  server.headersTimeout = 15_000;
  server.keepAliveTimeout = 5_000;
  server.maxRequestsPerSocket = 1_000;
  server.on('error', () => {
    console.error('No se pudo iniciar el servidor HTTP.');
    runtime.close();
    void database.connection.close().finally(() => { process.exitCode = 1; });
  });
  let stopping = false;
  const shutdown = () => {
    if (stopping) return;
    stopping = true;
    const timeout = setTimeout(() => process.exit(1), 10_000);
    timeout.unref();
    server.close(() => {
      runtime.close();
      void database.connection.close().finally(() => { clearTimeout(timeout); });
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}
main().catch(() => {
  console.error('No se pudo iniciar MarketNear: revisa la configuración y disponibilidad de MongoDB. En producción, ejecuta npm run db:prepare antes de arrancar.');
  process.exitCode = 1;
});

