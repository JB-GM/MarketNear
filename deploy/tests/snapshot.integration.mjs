import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import fs from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID, generateKeyPairSync } from 'node:crypto';
import { captureSnapshot, restoreSnapshot } from '../lib/snapshot.mjs';

// Explicit opt-in to a dedicated local replica set. Never connects to Atlas.
const base = process.env.SNAPSHOT_TEST_URI;
if (base !== 'mongodb://127.0.0.1:27019/?replicaSet=mnqa') throw new Error('Dedicated loopback replica set required');
const suffix = randomUUID().replaceAll('-', '');
const sourceName = 'marketnear_test_' + suffix, targetName = 'marketnear_restore_' + suffix;
const client = new mongoose.mongo.MongoClient(base);
const root = await fs.mkdtemp(path.join(tmpdir(), 'marketnear-snapshot-test-'));
const uploadRoot = path.join(root, 'uploads'), restoreRoot = path.join(root, targetName);
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
try {
  await client.connect();
  await fs.mkdir(path.join(uploadRoot, 'published'), { recursive: true });
  const source = client.db(sourceName);
  for (const name of ['users', 'otps', 'zones', 'listings', 'interactions', 'messages', 'reviews', 'reports']) await source.createCollection(name);
  await source.collection('users').createIndex({ email: 1 }, { unique: true });
  const identity = new mongoose.mongo.ObjectId(), date = new Date();
  await source.collection('users').insertOne({ _id: identity, email: 'snapshot@example.test', createdAt: date, passwordHash: 'TEST-ONLY-SECRET' });
  const image = randomUUID() + '.webp', data = Buffer.from('test-image-bytes');
  await fs.writeFile(path.join(uploadRoot, 'published', image), data);
  await source.collection('listings').insertOne({ sellerId: identity, images: ['/uploads/' + image] });
  const result = await captureSnapshot({ uri: base.replace('/?', '/' + sourceName + '?'), uploadRoot, outputDir: path.join(root, 'copies'), publicKey });
  assert.equal(result.images, 1); assert.equal(result.counts.users, 1);
  const snapshot = path.join(root, 'copies', result.file);
  assert.equal((await fs.readFile(snapshot)).includes(Buffer.from('TEST-ONLY-SECRET')), false);
  const options = { snapshot, uri: base.replace('/?', '/' + targetName + '?'), uploadRoot: restoreRoot, privateKey };
  await restoreSnapshot(options);
  const restored = await client.db(targetName).collection('users').findOne();
  assert.equal(restored._id.toString(), identity.toString()); assert.equal(restored.createdAt.getTime(), date.getTime());
  assert.equal(restored.passwordHash, 'TEST-ONLY-SECRET');
  assert.deepEqual(await fs.readFile(path.join(restoreRoot, 'published', image)), data);
  assert.ok((await client.db(targetName).collection('users').listIndexes().toArray()).some(index => index.unique));
  await assert.rejects(restoreSnapshot(options));
  const corrupted = await fs.readFile(snapshot); corrupted[Math.floor(corrupted.length / 2)] ^= 1;
  const broken = path.join(root, 'corrupt.mnbackup'); await fs.writeFile(broken, corrupted);
  await assert.rejects(restoreSnapshot({ ...options, snapshot: broken, uri: base.replace('/?', '/' + targetName + '_corrupt?'), uploadRoot: restoreRoot + '_corrupt' }));
  assert.equal((await client.db(targetName + '_corrupt').listCollections().toArray()).length, 0);
  await fs.unlink(path.join(uploadRoot, 'published', image));
  await assert.rejects(captureSnapshot({ uri: base.replace('/?', '/' + sourceName + '?'), uploadRoot, outputDir: path.join(root, 'missing'), publicKey }));
  assert.deepEqual(await fs.readdir(path.join(root, 'missing')), []);
  console.log('OK snapshot consistente, cifrado autenticado, BSON, foto, índices, no sobrescritura, corrupción sin escrituras y foto ausente sin respaldo parcial.');
} finally {
  for (const name of [sourceName, targetName, targetName + '_corrupt']) await client.db(name).dropDatabase();
  await client.close(); await fs.rm(root, { recursive: true, force: true });
}
