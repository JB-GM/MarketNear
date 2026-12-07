import fs from 'node:fs/promises';
import path from 'node:path';
import { captureSnapshot } from '../lib/snapshot.mjs';

export function startBackups(env) {
  if (!env.BACKUP_PUBLIC_KEY) { console.log('Respaldo automático pendiente de configurar.'); return; }
  const outputDir = '/var/data/marketnear/backups';
  let running = false, lastAttempt = 0;
  async function tick() {
    if (running || Date.now() - lastAttempt < 3600_000) return;
    const day = new Date().toISOString().slice(0, 10);
    const statusFile = path.join(outputDir, 'status.json');
    const status = await fs.readFile(statusFile, 'utf8').then(JSON.parse).catch(() => null);
    if (status?.day === day) return;
    running = true; lastAttempt = Date.now();
    try {
      const result = await captureSnapshot({ uri: env.MONGODB_URI, uploadRoot: env.UPLOAD_ROOT,
        outputDir, publicKey: Buffer.from(env.BACKUP_PUBLIC_KEY, 'base64').toString('utf8') });
      await fs.writeFile(statusFile + '.tmp', JSON.stringify({ day, completedAt: new Date().toISOString(), ...result }), { mode: 0o600 });
      await fs.rename(statusFile + '.tmp', statusFile);
      const files = (await fs.readdir(outputDir)).filter(name => /^marketnear-[a-z0-9-]+\.mnbackup$/i.test(name)).sort().reverse();
      for (const old of files.slice(7)) await fs.unlink(path.join(outputDir, old));
      console.log('Respaldo cifrado diario completado. Copia externa a cargo del recolector de esta PC.');
    } catch { console.error('Respaldo diario fallido. Revisar conectividad, cuota, espacio y copia externa; no se muestran secretos.'); }
    finally { running = false; }
  }
  const first = setTimeout(() => { void tick().catch(() => console.error('No se pudo revisar el estado de respaldo.')); }, 30_000);
  first.unref();
  const timer = setInterval(() => { void tick().catch(() => console.error('No se pudo revisar el estado de respaldo.')); }, 60_000);
  timer.unref();
}
