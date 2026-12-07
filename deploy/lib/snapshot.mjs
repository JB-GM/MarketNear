import { createReadStream, createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGzip, createGunzip } from 'node:zlib';
import { createInterface } from 'node:readline';
import { randomBytes, randomUUID, publicEncrypt, privateDecrypt, createCipheriv, createDecipheriv, createHash } from 'node:crypto';
const require = createRequire(new URL('../../apps/api/package.json', import.meta.url));
const { MongoClient, BSON } = require('mongoose').mongo;
const collections = ['users', 'otps', 'zones', 'listings', 'interactions', 'messages', 'reviews', 'reports'];
const imageName = /^[a-f0-9-]{36}\.webp$/;
const magic = Buffer.from('MNBACK01');
const hash = buffer => createHash('sha256').update(buffer).digest('hex');
const encode = record => BSON.EJSON.stringify(record, { relaxed: false }) + '\n';
async function* records(file) {
  const lines = createInterface({ input: createReadStream(file), crlfDelay: Infinity });
  for await (const line of lines) yield BSON.EJSON.parse(line, { relaxed: false });
}

// A read-only snapshot transaction keeps all collections at one database point.
// Photos are immutable UUID files. A concurrent deletion fails the entire capture.
export async function captureSnapshot({ uri, uploadRoot, outputDir, publicKey }) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000, maxPoolSize: 2 });
  const id = 'marketnear-' + new Date().toISOString().replace(/[-:.]/g, '') + '-' + randomUUID() + '.mnbackup';
  const destination = path.join(outputDir, id), partial = destination + '.partial';
  let session;
  try {
    await client.connect();
    const db = client.db();
    if (!db.databaseName || ['admin', 'local', 'config', 'test'].includes(db.databaseName)) throw new Error('Invalid source');
    const metadata = [];
    for (const name of collections) metadata.push({ name, indexes: await db.collection(name).listIndexes().toArray() });
    await fs.mkdir(outputDir, { recursive: true, mode: 0o700 });
    const disk = await fs.statfs(outputDir);
    const budget = Math.min(512 * 1024 * 1024, disk.bavail * disk.bsize - 256 * 1024 * 1024);
    if (budget <= 0) throw new Error('Insufficient disk reserve');
    const key = randomBytes(32), iv = randomBytes(12);
    const wrapped = publicEncrypt({ key: publicKey, oaepHash: 'sha256' }, key);
    const header = Buffer.from(JSON.stringify({ key: wrapped.toString('base64'), iv: iv.toString('base64') }));
    const length = Buffer.alloc(4); length.writeUInt32BE(header.length);
    await fs.writeFile(partial, Buffer.concat([magic, length, header]), { flag: 'wx', mode: 0o600 });
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(Buffer.concat([magic, length, header]));
    session = client.startSession({ causalConsistency: false });
    session.startTransaction({ readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' }, maxCommitTimeMS: 5000 });
    const counts = {}, images = new Set();
    let size = 0;
    async function* contents() {
      yield encode({ type: 'header', format: 1, dbName: db.databaseName, createdAt: new Date(), metadata });
      for (const name of collections) {
        counts[name] = 0;
        for await (const document of db.collection(name).find({}, { session, maxTimeMS: 45000 })) {
          const record = encode({ type: 'document', collection: name, document });
          size += Buffer.byteLength(record);
          if (size > 512 * 1024 * 1024) throw new Error('Snapshot size limit');
          counts[name]++;
          if (name === 'listings') for (const image of document.images ?? []) {
            if (!image.startsWith('/uploads/') || !imageName.test(image.slice(9))) throw new Error('Invalid image path');
            images.add(image.slice(9));
          }
          yield record;
        }
      }
      for (const name of images) {
        const source = path.join(uploadRoot, 'published', name);
        if (!(await fs.lstat(source)).isFile()) throw new Error('Invalid image entry');
        const data = await fs.readFile(source);
        if (data.length > 4 * 1024 * 1024) throw new Error('Invalid image size');
        size += data.length;
        if (size > 512 * 1024 * 1024) throw new Error('Snapshot size limit');
        yield encode({ type: 'image', name, sha256: hash(data), data: data.toString('base64') });
      }
      yield encode({ type: 'end', counts, images: images.size });
    }
    let written = 0;
    const limit = new Transform({ transform(chunk, _encoding, callback) {
      written += chunk.length;
      callback(written > budget ? new Error('Disk reserve limit') : null, chunk);
    } });
    await pipeline(Readable.from(contents()), createGzip(), cipher, limit, createWriteStream(partial, { flags: 'a', mode: 0o600 }));
    await session.commitTransaction();
    await fs.appendFile(partial, cipher.getAuthTag());
    await fs.rename(partial, destination);
    return { file: id, counts, images: images.size, bytes: (await fs.stat(destination)).size };
  } finally {
    if (session?.inTransaction()) await session.abortTransaction().catch(() => {});
    await session?.endSession();
    await client.close();
    await fs.rm(partial, { force: true });
  }
}

export async function restoreSnapshot({ snapshot, uri, uploadRoot, privateKey }) {
  if (!/^marketnear_restore_[a-z0-9_]+$/.test(path.basename(path.resolve(uploadRoot)))) throw new Error('Isolated upload root required');
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000, maxPoolSize: 2 });
  const temporary = await fs.mkdtemp(path.join(tmpdir(), 'marketnear-snapshot-'));
  const plain = path.join(temporary, 'snapshot.jsonl');
  try {
    // Authenticate all ciphertext before touching the destination database/files.
    const file = await fs.open(snapshot, 'r');
    let offset, header, tag, total;
    try {
      total = (await file.stat()).size;
      const prefix = Buffer.alloc(12); await file.read(prefix, 0, 12, 0);
      if (!prefix.subarray(0, 8).equals(magic)) throw new Error('Invalid backup');
      const length = prefix.readUInt32BE(8);
      if (length < 1 || length > 8192 || total <= 12 + length + 16) throw new Error('Invalid header');
      header = Buffer.alloc(length); await file.read(header, 0, length, 12);
      tag = Buffer.alloc(16); await file.read(tag, 0, 16, total - 16);
      offset = 12 + length;
    } finally { await file.close(); }
    const encrypted = JSON.parse(header.toString());
    const key = privateDecrypt({ key: privateKey, oaepHash: 'sha256' }, Buffer.from(encrypted.key, 'base64'));
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(encrypted.iv, 'base64'));
    const length = Buffer.alloc(4); length.writeUInt32BE(header.length);
    decipher.setAAD(Buffer.concat([magic, length, header])); decipher.setAuthTag(tag);
    await pipeline(createReadStream(snapshot, { start: offset, end: total - 17 }), decipher, createGunzip(), createWriteStream(plain, { flags: 'wx', mode: 0o600 }));
    let metadata, end;
    const counts = {}, images = new Set(), references = new Set();
    for await (const record of records(plain)) {
      if (end) throw new Error('Trailing records');
      if (record.type === 'header') {
        if (metadata || Number(record.format) !== 1) throw new Error('Invalid manifest');
        metadata = record;
      } else if (record.type === 'document') {
        if (!metadata || !collections.includes(record.collection) || !record.document?._id) throw new Error('Invalid collection');
        counts[record.collection] = (counts[record.collection] ?? 0) + 1;
        if (record.collection === 'listings') for (const ref of record.document.images ?? []) {
          if (!ref.startsWith('/uploads/') || !imageName.test(ref.slice(9))) throw new Error('Invalid reference');
          references.add(ref.slice(9));
        }
      } else if (record.type === 'image') {
        if (!imageName.test(record.name) || images.has(record.name) || hash(Buffer.from(record.data, 'base64')) !== record.sha256) throw new Error('Image integrity failed');
        images.add(record.name);
      } else if (record.type === 'end') end = record;
      else throw new Error('Unknown record');
    }
    if (!metadata || !end || Number(end.images) !== images.size || references.size !== images.size || [...references].some(name => !images.has(name))) throw new Error('Incomplete snapshot');
    for (const name of collections) if (Number(end.counts[name]) !== (counts[name] ?? 0)) throw new Error('Count mismatch');
    await client.connect();
    const db = client.db();
    if (!/^marketnear_restore_[a-z0-9_]+$/.test(db.databaseName) || db.databaseName === metadata.dbName || (await db.listCollections().toArray()).length) throw new Error('Empty isolated database required');
    await fs.mkdir(uploadRoot, { mode: 0o700 });
    await fs.mkdir(path.join(uploadRoot, 'published'), { mode: 0o700 });
    for (const name of collections) await db.createCollection(name);
    for await (const record of records(plain)) {
      if (record.type === 'document') await db.collection(record.collection).insertOne(record.document);
      if (record.type === 'image') await fs.writeFile(path.join(uploadRoot, 'published', record.name), Buffer.from(record.data, 'base64'), { flag: 'wx', mode: 0o600 });
    }
    for (const entry of metadata.metadata) {
      if (!collections.includes(entry.name)) throw new Error('Invalid index collection');
      for (const { v, ns, ...index } of entry.indexes) if (index.name !== '_id_') await db.collection(entry.name).createIndexes([index]);
    }
    return { counts: end.counts, images: images.size };
  } finally { await client.close(); await fs.rm(temporary, { recursive: true, force: true }); }
}
