import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderEnvironment } from './render-env.mjs';
try {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('../../apps/api/dist/scripts/prepare-db.js', import.meta.url))], { env: renderEnvironment(process.env), stdio: 'inherit', windowsHide: true });
  process.exitCode = result.status ?? 1;
} catch { console.error('Preparación Render fallida. Revisar variables y acceso a Atlas. No se muestran secretos.'); process.exitCode = 1; }
