import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const { values } = parseArgs({ options: { out: { type: 'string' } } });
if (!values.out) { console.error('Uso: npm run release:prepare -- --out /ruta/nueva'); process.exit(1); }
const destination = path.resolve(values.out);
const blocked = name => name === 'node_modules' || name === '.git' || name === 'dist' || name === 'var' || name === 'work'
  || name === 'outputs' || name === '.expo' || name === '.env' || (name.startsWith('.env.') && name !== '.env.example') || name.endsWith('.log');
const manifest = {};
async function copy(relative) {
  const source = path.join(root, relative), target = path.join(destination, relative);
  const entry = await fs.lstat(source);
  if (entry.isSymbolicLink()) throw new Error('No se empaquetan enlaces: ' + relative);
  if (entry.isDirectory()) {
    for (const name of await fs.readdir(source)) if (!blocked(name)) await copy(path.join(relative, name));
  } else if (entry.isFile()) {
    const content = await fs.readFile(source);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, content, { flag: 'wx' });
    manifest[relative.replaceAll(path.sep, '/')] = createHash('sha256').update(content).digest('hex');
  }
}
try {
  if (destination === root || root.startsWith(destination + path.sep) || destination.startsWith(root + path.sep)) throw new Error('Destino inválido.');
  await fs.mkdir(destination, { recursive: false });
  for (const file of ['render.yaml', 'package.json', 'package-lock.json', 'tsconfig.base.json', 'README.md',
    'apps/api/package.json', 'apps/api/tsconfig.json', 'apps/api/tsconfig.tests.json',
    'apps/web/package.json', 'apps/web/tsconfig.json', 'apps/web/tsconfig.tests.json', 'apps/web/vite.config.ts', 'apps/web/index.html',
    'apps/android/package.json', 'packages/shared/package.json', 'packages/shared/tsconfig.json']) await copy(file);
  for (const dir of ['apps/api/src', 'apps/api/tests', 'apps/web/src', 'apps/web/tests', 'packages/shared/src', 'deploy', 'scripts']) await copy(dir);
  await fs.writeFile(path.join(destination, 'release-manifest.json'), JSON.stringify({ createdAt: new Date().toISOString(), files: manifest }, null, 2), { flag: 'wx' });
  console.log('Paquete de código preparado sin secretos, dependencias locales ni datos de usuarios: ' + destination);
} catch { console.error('No se pudo preparar el paquete. Usa un directorio nuevo con carpeta padre existente.'); process.exitCode = 1; }
