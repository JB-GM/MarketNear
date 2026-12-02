import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import request from 'supertest';
import { connectDatabase, pingDatabase } from '../src/config/database.js';
import { parseEnv } from '../src/config/env.js';
import { seedZones } from '../src/modules/zones/zones.seed.js';
import { harness } from './helpers.js';

test('producción requiere URI explícita con usuario, contraseña y base de aplicación', () => {
  const env = {
    NODE_ENV: 'production', OTP_SECRET: 'ab'.repeat(32), JWT_SECRET: 'cd'.repeat(32),
    SMTP_USER: 'qa@example.com', SMTP_PASS: 'placeholder',
    PUBLIC_ORIGIN: 'https://marketnear.example', UPLOAD_ROOT: '/var/lib/marketnear/uploads',
  };
  for (const uri of [undefined, 'mongodb://127.0.0.1/marketnear_prod',
    'mongodb://app@127.0.0.1/marketnear_prod', 'mongodb://app:fake@127.0.0.1/',
    'mongodb://app:fake@127.0.0.1/admin']) {
    assert.throws(() => parseEnv({ ...env, MONGODB_URI: uri }));
  }
  const uri = 'mongodb://app:fake@127.0.0.1/marketnear_prod?authSource=marketnear_prod';
  assert.equal(parseEnv({ ...env, MONGODB_URI: uri }).MONGODB_URI, uri);
  assert.equal(parseEnv({ ...env, NODE_ENV: 'development' }).MONGODB_URI, 'mongodb://127.0.0.1:27017/marketnear');
});

test('preparación conserva datos; verificación no crea índices; catálogo, TTL y orden indexado', async () => {
  const uri = new URL(process.env.MONGODB_TEST_URI ?? 'mongodb://127.0.0.1:27017/marketnear_test');
  assert.equal(uri.protocol, 'mongodb:');
  assert.ok(['localhost', '127.0.0.1'].includes(uri.hostname));
  assert.equal(uri.pathname, '/marketnear_test');
  const name = 'marketnear_test_' + process.pid + '_' + randomBytes(6).toString('hex');
  uri.pathname = '/' + name;
  const probe = await connectDatabase(uri.toString(), 'connect');
  try {
    await assert.rejects(connectDatabase(uri.toString(), 'verify'), /Faltan índices/);
    assert.deepEqual(await probe.connection.db!.listCollections().toArray(), []);
    const first = await connectDatabase(uri.toString(), 'prepare');
    let zoneId: string;
    let userId: string;
    try {
      await seedZones(first.models);
      zoneId = (await first.models.Zone.findOne().sort({ name: 1 }).orFail()).id;
      userId = (await first.models.User.create({ email: 'preservar@example.com' })).id;
      await first.models.Listing.collection.createIndex({ price: 1 }, { name: 'extra_conservado' });
    } finally { await first.connection.close(); }

    const second = await connectDatabase(uri.toString(), 'prepare');
    try {
      await seedZones(second.models);
      assert.equal(await second.models.Zone.countDocuments(), 4);
      assert.ok(await second.models.Zone.exists({ _id: zoneId }));
      assert.ok(await second.models.User.exists({ _id: userId }));
      assert.ok((await second.models.Otp.listIndexes()).some(i => i.key.expiresAt === 1 && i.expireAfterSeconds === 0));
      assert.ok((await second.models.User.listIndexes()).some(i => i.key.email === 1 && i.unique));
      const indexes = await second.models.Listing.listIndexes();
      assert.ok(indexes.some(i => i.name === 'extra_conservado'));
      const user = await second.models.User.findById(userId).orFail();
      for (const [hint, filter] of [
        ['seller_visible_recent', { sellerId: user._id }],
        ['category_visible_recent', { status: 'activa', category: 'tecnologia' }],
      ] as const) {
        const explain = await second.models.Listing.collection.find({ ...filter, deletedAt: null })
          .sort({ createdAt: -1, _id: -1 }).hint(hint).limit(20).explain('queryPlanner');
        const plan = JSON.stringify(explain.queryPlanner.winningPlan);
        assert.ok(plan.includes(hint));
        assert.doesNotMatch(plan, /"stage":"SORT"/);
      }
      await pingDatabase(second.connection);
    } finally { await second.connection.close(); }
    const verified = await connectDatabase(uri.toString(), 'verify');
    await verified.connection.close();
  } finally {
    try {
      assert.equal(probe.connection.name, name);
      await probe.connection.dropDatabase();
    } finally { await probe.connection.close(); }
  }
});

test('readiness devuelve 503 sin detalles internos; liveness sigue disponible', async () => {
  let available = true;
  const h = await harness({ checkDatabase: async () => {
    if (!available) throw new Error('dato interno simulado');
  } });
  try {
    await request(h.app).get('/ready').expect(200, { status: 'ready' });
    available = false;
    await request(h.app).get('/ready').expect(503, { status: 'unavailable' });
    await request(h.app).get('/health').expect(200, { status: 'ok' });
  } finally { await h.close(); }
});
