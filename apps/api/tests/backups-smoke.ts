import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import sharp from 'sharp';
import { harness } from './helpers.js';
import { actor, listingBody } from './listing-fixtures.js';
import { seedZones } from '../src/modules/zones/zones.seed.js';

const h = await harness();
const targetDb = h.connection.name + '_restore_check';
const password = randomBytes(24).toString('hex');
let userCreated = false;
const script = fileURLToPath(new URL('../../../deploy/backup.mjs', import.meta.url));
function run(args: string[]) {
  return new Promise<{ code: number | null; output: string }>((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', chunk => { output += chunk; }); child.stderr.on('data', chunk => { output += chunk; });
    child.once('error', reject); child.once('exit', code => resolve({ code, output }));
  });
}
try {
  assert.ok(/^marketnear_test_\d+_[a-f0-9]+_restore_check$/.test(targetDb));
  const probe = createServer().listen(0, '127.0.0.1'); await once(probe, 'listening');
  const address = probe.address(); assert.ok(address && typeof address !== 'string');
  const port = address.port; await new Promise<void>(resolve => probe.close(() => resolve()));
  await seedZones(h.models);
  const zone = (await h.models.Zone.findOne().orFail()).id;
  const seller = await actor(h, 'backup-qa@example.test', zone);
  const listing = await request(h.app).post('/api/listings').set('Authorization', seller.header).send(listingBody).expect(201);
  const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#6badeb' } }).png().toBuffer();
  await request(h.app).post('/api/listings/' + listing.body.listing.id + '/images').set('Authorization', seller.header)
    .attach('images', png, { filename: 'qa.png', contentType: 'image/png' }).expect(201);
  await h.connection.db!.command({ createUser: 'backup_qa', pwd: password, roles: [
    { role: 'readWrite', db: h.connection.name }, { role: 'readWrite', db: targetDb },
  ] }); userCreated = true;
  const sourceUri = new URL(h.connection.getClient().options.hosts[0]!.host === 'localhost' ? 'mongodb://localhost' : 'mongodb://127.0.0.1');
  sourceUri.port = String(h.connection.getClient().options.hosts[0]!.port);
  sourceUri.username = 'backup_qa'; sourceUri.password = password; sourceUri.pathname = '/' + h.connection.name;
  sourceUri.searchParams.set('authSource', h.connection.name);
  const sourceEnv = join(h.storageRoot, 'source.env'), restoreEnv = join(h.storageRoot, 'restore.env');
  const restoreRoot = join(h.storageRoot, 'marketnear_restore_check');
  const env = (uri: string, uploads: string) => Object.entries({ NODE_ENV: 'production', PORT: String(port),
    PUBLIC_ORIGIN: 'https://marketnear.example', MONGODB_URI: uri, UPLOAD_ROOT: uploads,
    OTP_SECRET: h.config.OTP_SECRET, JWT_SECRET: h.config.JWT_SECRET, SMTP_USER: 'qa@example.test', SMTP_PASS: 'dummy-test-only',
  }).map(([key, value]) => key + '=' + JSON.stringify(value)).join('\n');
  await writeFile(sourceEnv, env(sourceUri.toString(), h.storageRoot));
  sourceUri.pathname = '/' + targetDb;
  await writeFile(restoreEnv, env(sourceUri.toString(), restoreRoot));
  const snapshots = join(h.storageRoot, 'snapshots'); await mkdir(snapshots);
  const backup = await run(['--action', 'backup', '--env', sourceEnv, '--out', snapshots]);
  assert.equal(backup.output.includes(password), false); assert.equal(backup.code, 0, backup.output);
  const snapshot = join(snapshots, (await readdir(snapshots)).find(name => !name.startsWith('.'))!);
  const restored = await run(['--action', 'restore', '--env', restoreEnv, '--snapshot', snapshot]);
  assert.equal(restored.output.includes(password), false); assert.equal(restored.code, 0, restored.output);
  const db = h.connection.getClient().db(targetDb);
  assert.equal(await db.collection('users').countDocuments(), await h.models.User.countDocuments());
  assert.equal(await db.collection('listings').countDocuments(), 1);
  const before = await readdir(join(h.storageRoot, 'published')), after = await readdir(join(restoreRoot, 'published'));
  assert.deepEqual(after, before);
  assert.deepEqual(await readFile(join(restoreRoot, 'published', after[0]!)), await readFile(join(h.storageRoot, 'published', before[0]!)));
  const repeat = await run(['--action', 'restore', '--env', restoreEnv, '--snapshot', snapshot]);
  assert.equal(repeat.code, 1, 'No sobrescribe una base restaurada no vacía.');
  await writeFile(join(snapshot, 'database.archive.gz'), 'corrupt');
  await db.dropDatabase();
  await writeFile(restoreEnv, env(sourceUri.toString(), join(h.storageRoot, 'marketnear_restore_corrupt')));
  const corrupt = await run(['--action', 'restore', '--env', restoreEnv, '--snapshot', snapshot]);
  assert.equal(corrupt.code, 1, 'Rechaza el respaldo alterado.');
  assert.ok(corrupt.output.includes('integridad del respaldo'));
  console.log('Backup smoke OK: copia/restauración real de MongoDB y fotos; rechaza sobrescritura y corrupción. Datos temporales, sin credenciales mostradas.');
} finally {
  if (/^marketnear_test_\d+_[a-f0-9]+_restore_check$/.test(targetDb)) await h.connection.getClient().db(targetDb).dropDatabase();
  if (userCreated) await h.connection.db!.command({ dropUser: 'backup_qa' });
  await h.close();
}
