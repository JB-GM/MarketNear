import fs from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { captureSnapshot, restoreSnapshot } from './lib/snapshot.mjs';
try {
  const { values } = parseArgs({ options: { action: { type: 'string' }, snapshot: { type: 'string' }, out: { type: 'string' } } });
  if (values.action === 'backup') {
    const result = await captureSnapshot({ uri: process.env.MONGODB_URI, uploadRoot: process.env.UPLOAD_ROOT,
      outputDir: values.out ?? '/var/data/marketnear/backups', publicKey: Buffer.from(process.env.BACKUP_PUBLIC_KEY ?? '', 'base64').toString() });
    console.log(JSON.stringify(result));
  } else if (values.action === 'restore') {
    if (!process.env.RESTORE_MONGODB_URI || !process.env.RESTORE_UPLOAD_ROOT || !process.env.BACKUP_PRIVATE_KEY_FILE || !values.snapshot) throw new Error();
    const result = await restoreSnapshot({ snapshot: values.snapshot, uri: process.env.RESTORE_MONGODB_URI,
      uploadRoot: process.env.RESTORE_UPLOAD_ROOT, privateKey: await fs.readFile(process.env.BACKUP_PRIVATE_KEY_FILE, 'utf8') });
    console.log(JSON.stringify(result));
  } else throw new Error();
} catch { console.error('Respaldo/restauración rechazado. Revisar configuración, integridad y destino aislado vacío. No se muestran secretos.'); process.exitCode = 1; }
