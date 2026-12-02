import { readFile, stat, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { resolve, join, dirname, basename } from 'node:path';
import { parseArgs } from 'node:util';
import dotenv from 'dotenv';
import { parseEnv } from '../config/env.js';
import { connectDatabase, pingDatabase } from '../config/database.js';
import { SmtpEmailSender } from '../email/smtp-email-sender.js';

let step = 'argumentos/configuración';
async function main() {
  const { values } = parseArgs({ options: { env: { type: 'string' }, offline: { type: 'boolean', default: false }, 'process-env': { type: 'boolean', default: false } } });
  if (Boolean(values.env) === values['process-env']) throw new Error();
  const input = values['process-env'] ? process.env : dotenv.parse(await readFile(resolve(values.env!)));
  if (input.NODE_ENV !== 'production') throw new Error();
  const config = parseEnv(input);
  if (new URL(config.PUBLIC_ORIGIN!).hostname.endsWith('.example')) throw new Error();
  if (config.WEB_ROOT) await readFile(join(config.WEB_ROOT, 'index.html'));
  console.log('Configuración de producción válida. No se muestran secretos.');
  if (values.offline) {
    console.log('Modo offline: base de datos, SMTP y almacenamiento todavía no verificados.');
    return;
  }
  step = 'almacenamiento persistente';
  const root = resolve(config.UPLOAD_ROOT!);
  if (!(await stat(root)).isDirectory()) throw new Error();
  const temporary = await mkdtemp(join(root, '.marketnear-preflight-'));
  try {
    const file = join(temporary, 'probe');
    await writeFile(file, 'marketnear-preflight', { flag: 'wx' });
    if (await readFile(file, 'utf8') !== 'marketnear-preflight') throw new Error();
  } finally {
    if (dirname(temporary) !== root || !basename(temporary).startsWith('.marketnear-preflight-')) throw new Error();
    await rm(temporary, { recursive: true, force: true });
  }
  console.log('Almacenamiento: lectura y escritura aprobadas.');
  step = 'MongoDB autenticado e índices';
  const database = await connectDatabase(config.MONGODB_URI, 'verify');
  try {
    await pingDatabase(database.connection);
    console.log('MongoDB: conexión e índices declarados aprobados. No se modificaron datos.');
  } finally { await database.connection.close(); }
  step = 'autenticación SMTP';
  await new SmtpEmailSender(config.SMTP_USER!, config.SMTP_PASS!).verify();
  console.log('SMTP: autenticación aprobada; no se enviaron correos.');
  console.log('Verificación previa aprobada. Aún se requiere comprobar HTTPS y restauración en el servidor.');
}
main().catch(() => {
  console.error('Verificación de producción fallida en: ' + step + '. No se muestran credenciales ni errores internos.');
  process.exitCode = 1;
});
