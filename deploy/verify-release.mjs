import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';

try {
  const { values } = parseArgs({ options: { dir: { type: 'string' } } });
  const root = path.resolve(values.dir ?? fileURLToPath(new URL('../', import.meta.url)));
  const manifestFile = path.join(root, 'release-manifest.json');
  if (!(await fs.lstat(manifestFile)).isFile()) throw new Error();
  const { files } = JSON.parse(await fs.readFile(manifestFile, 'utf8'));
  if (!files || Array.isArray(files) || typeof files !== 'object' || !Object.keys(files).length) throw new Error();
  const forbidden = name => ['node_modules', '.git', '.env', 'var', 'work', 'outputs', 'dist', '.expo'].includes(name)
    || (name.startsWith('.env.') && name !== '.env.example') || /\.(log|pem|key|p12|pfx|jks|keystore)$/i.test(name);
  const expected = new Set(Object.keys(files));
  for (const [name, hash] of Object.entries(files)) {
    const parts = name.split('/');
    if (name.includes('\\') || parts.some(part => !part || part === '.' || part === '..' || part.includes(':') || forbidden(part))
      || name === 'release-manifest.json' || !/^[a-f0-9]{64}$/.test(hash)) throw new Error();
  }
  async function inspect(relative = '') {
    for (const name of await fs.readdir(path.join(root, relative))) {
      const key = relative ? relative + '/' + name : name;
      const entry = await fs.lstat(path.join(root, key));
      if (entry.isSymbolicLink() || forbidden(name)) throw new Error();
      if (entry.isDirectory()) await inspect(key);
      else if (entry.isFile()) {
        if (key === 'release-manifest.json') continue;
        if (!expected.delete(key)) throw new Error();
        const hash = createHash('sha256').update(await fs.readFile(path.join(root, key))).digest('hex');
        if (hash !== files[key]) throw new Error();
      } else throw new Error();
    }
  }
  await inspect();
  if (expected.size) throw new Error();
  console.log('Integridad del paquete aprobada: ' + Object.keys(files).length + ' archivos; sin archivos adicionales ni secretos de entorno/clave.');
} catch {
  console.error('Paquete rechazado: manifiesto inválido, archivos faltantes, alterados, adicionales o excluidos. Verificar antes de instalar dependencias.');
  process.exitCode = 1;
}
