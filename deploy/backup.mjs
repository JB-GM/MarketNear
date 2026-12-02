import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { randomUUID, createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { parseArgs } from 'node:util';
import { createConnection } from 'node:net';
const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(new URL('../apps/api/package.json', import.meta.url));
const { MongoClient } = require('mongoose').mongo;
const imageName = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/;
process.umask(0o077);
const digest = async file => {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
};
const portOpen = config => new Promise(resolve => {
  const host = ['0.0.0.0', '::'].includes(config.HOST) ? '127.0.0.1' : config.HOST;
  const socket = createConnection({ host, port: config.PORT });
  socket.setTimeout(1500);
  socket.once('connect', () => { socket.destroy(); resolve(true); });
  socket.once('error', () => { socket.destroy(); resolve(false); });
  socket.once('timeout', () => { socket.destroy(); resolve(true); });
});
async function run(tool, args) {
  await new Promise((resolve, reject) => {
    const child = spawn(tool, args, { windowsHide: true, stdio: ['ignore', 'ignore', 'ignore'] });
    child.once('error', reject); child.once('exit', code => code === 0 ? resolve() : reject(new Error()));
  });
}
let configFile;
let client;
let step = 'argumentos y configuración';
try {
  const { values } = parseArgs({ options: { action: { type: 'string' }, env: { type: 'string' }, out: { type: 'string' }, snapshot: { type: 'string' } } });
  if (!['backup', 'restore'].includes(values.action) || !values.env) throw new Error();
  const { parseEnv } = await import(new URL('../apps/api/dist/config/env.js', import.meta.url));
  const config = parseEnv(require('dotenv').parse(await fs.readFile(path.resolve(values.env))));
  if (config.NODE_ENV !== 'production') throw new Error();
  client = new MongoClient(config.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  const dbName = client.options.dbName;
  configFile = path.join(tmpdir(), 'marketnear-tools-' + randomUUID() + '.json');
  let toolsUri = config.MONGODB_URI;
  if (values.action === 'restore') {
    const base = toolsUri.replace(/(mongodb(?:\+srv)?:\/\/[^/]+)\/[^?]*/, '$1/').split('?')[0];
    const query = new URLSearchParams(toolsUri.split('?')[1] ?? '');
    query.set('authSource', client.options.credentials?.source ?? dbName);
    toolsUri = base + '?' + query.toString();
  }
  await fs.writeFile(configFile, JSON.stringify({ uri: toolsUri }), { mode: 0o600, flag: 'wx' });
  if (values.action === 'backup') {
    if (!values.out || values.snapshot) throw new Error();
    step = 'detener escrituras de la API';
    if (await portOpen(config)) throw new Error();
    step = 'copia de base y fotos';
    const base = path.resolve(values.out);
    const name = new Date().toISOString().replaceAll(':', '-') + '-' + randomUUID();
    const working = path.join(base, '.partial-' + name), destination = path.join(base, name);
    await fs.mkdir(working, { recursive: true, mode: 0o700 });
    await run('mongodump', ['--config', configFile, '--archive=' + path.join(working, 'database.archive.gz'), '--gzip']);
    const files = { 'database.archive.gz': await digest(path.join(working, 'database.archive.gz')) };
    const published = path.resolve(config.UPLOAD_ROOT, 'published');
    await fs.mkdir(path.join(working, 'published'), { mode: 0o700 });
    const images = await fs.readdir(published, { withFileTypes: true }).catch(error => { if (error.code === 'ENOENT') return []; throw error; });
    for (const image of images) {
      if (!image.isFile() || !imageName.test(image.name)) throw new Error();
      const relative = 'published/' + image.name;
      await fs.copyFile(path.join(published, image.name), path.join(working, relative)); files[relative] = await digest(path.join(working, relative));
    }
    if (await portOpen(config)) throw new Error();
    await fs.writeFile(path.join(working, 'manifest.json'), JSON.stringify({ version: 1, dbName, createdAt: new Date().toISOString(), files }, null, 2), { mode: 0o600, flag: 'wx' });
    await fs.rename(working, destination);
    console.log('Respaldo completo con hashes. Destino: ' + destination);
  } else {
    if (!values.snapshot || values.out || !/_restore_[a-z0-9_]+$/.test(dbName) || !/^marketnear_restore_[a-z0-9_]+$/.test(path.basename(path.resolve(config.UPLOAD_ROOT)))) throw new Error();
    step = 'destino de restauración aislado y vacío';
    if ((await client.db().listCollections().toArray()).length) throw new Error();
    if (await portOpen(config)) throw new Error();
    const published = path.resolve(config.UPLOAD_ROOT, 'published');
    const existing = await fs.readdir(published).catch(error => { if (error.code === 'ENOENT') return []; throw error; });
    if (existing.length) throw new Error();
    const snapshot = path.resolve(values.snapshot);
    const manifest = JSON.parse(await fs.readFile(path.join(snapshot, 'manifest.json'), 'utf8'));
    if (manifest.version !== 1 || typeof manifest.dbName !== 'string' || manifest.dbName === dbName || !/^[a-zA-Z0-9_-]+$/.test(manifest.dbName) || !manifest.files?.['database.archive.gz']) throw new Error();
    step = 'integridad del respaldo';
    for (const [relative, expected] of Object.entries(manifest.files)) {
      if (relative !== 'database.archive.gz' && !(relative.startsWith('published/') && imageName.test(relative.slice(10)))) throw new Error();
      const entry = await fs.lstat(path.join(snapshot, relative));
      if (!entry.isFile() || !/^[a-f0-9]{64}$/.test(expected) || await digest(path.join(snapshot, relative)) !== expected) throw new Error();
    }
    step = 'restauración de base y fotos';
    await run('mongorestore', ['--config', configFile, '--archive=' + path.join(snapshot, 'database.archive.gz'), '--gzip', '--nsInclude=' + manifest.dbName + '.*', '--nsFrom=' + manifest.dbName + '.*', '--nsTo=' + dbName + '.*']);
    await fs.mkdir(published, { recursive: true, mode: 0o750 });
    for (const relative of Object.keys(manifest.files)) if (relative.startsWith('published/')) await fs.copyFile(path.join(snapshot, relative), path.join(published, relative.slice(10)), fs.constants.COPYFILE_EXCL);
    console.log('Restauración aislada completada. Verifica usuarios, publicaciones, fotos y chat antes de aprobarla.');
  }
} catch {
  console.error('Operación de respaldo/restauración fallida en: ' + step + '. No se muestran credenciales.'); process.exitCode = 1;
} finally { if (configFile) await fs.rm(configFile, { force: true }); await client?.close(); }
