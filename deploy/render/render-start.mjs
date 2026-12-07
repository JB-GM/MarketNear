import { mkdir, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderEnvironment } from './render-env.mjs';
import { startBackups } from './backup-scheduler.mjs';

try {
  Object.assign(process.env, renderEnvironment(process.env));
  // The persistent mount must already exist: never create a replacement mount.
  if (!(await stat('/var/data/marketnear')).isDirectory()) throw new Error();
  await mkdir(process.env.UPLOAD_ROOT, { recursive: true, mode: 0o750 });
  const check = spawnSync(process.execPath, [fileURLToPath(new URL('../../apps/api/dist/scripts/check-production.js', import.meta.url)), '--process-env'], { stdio: 'inherit', windowsHide: true });
  if (check.status !== 0) throw new Error();
  await import('../../apps/api/dist/server.js');
  startBackups(process.env);
} catch {
  console.error('Arranque Render rechazado. Revisar variables protegidas, disco, compilación, índices y SMTP. No se muestran secretos.');
  process.exitCode = 1;
}
