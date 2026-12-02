import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(new URL('../apps/api/package.json', import.meta.url));
if (process.argv.length !== 4 || process.argv[3] !== 'prepare-db') { console.error('Uso: node deploy/run-with-env.mjs /ruta/marketnear.env prepare-db'); process.exit(1); }
try {
  const input = require('dotenv').parse(readFileSync(resolve(process.argv[2])));
  if (input.NODE_ENV !== 'production') throw new Error();
  const result = spawnSync(process.execPath, [resolve(root, 'apps/api/dist/scripts/prepare-db.js')], {
    cwd: root, env: { ...process.env, ...input }, windowsHide: true, stdio: 'inherit',
  });
  process.exitCode = result.status ?? 1;
} catch { console.error('No se pudo cargar la configuración protegida.'); process.exitCode = 1; }
