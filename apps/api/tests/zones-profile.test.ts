import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { meResponseSchema, zonesResponseSchema } from '@marketnear/shared';
import { harness, type Harness } from './helpers.js';

async function login(h: Harness, email: string) {
  if (await h.models.User.exists({ email, emailVerified: true })) return h.auth.login({ email, password: 'Clave de pruebas 2026' });
  await h.auth.register({ email, password: 'Clave de pruebas 2026' });
  return h.auth.verifyEmail({ email, code: h.codes.get(email)! });
}
async function insertZone(h: Harness, name = 'Zona de prueba') {
  const result = await h.connection.collection('zones').insertOne({
    name, municipality: 'Huauchinango',
    center: { type: 'Point', coordinates: [-98.05, 20.17] },
  });
  return result.insertedId.toString();
}

test('catálogo público sin coordenadas y query estricta', async () => {
  const h = await harness();
  try {
    const zoneId = await insertZone(h);
    const response = await request(h.app).get('/api/zones').expect(200);
    const body = zonesResponseSchema.parse(response.body);
    assert.deepEqual(body.zones, [{ id: zoneId, name: 'Zona de prueba', municipality: 'Huauchinango' }]);
    assert.equal(JSON.stringify(body).includes('center'), false);
    assert.equal(JSON.stringify(body).includes('coordinates'), false);
    await request(h.app).get('/api/zones?includeCenter=true').expect(400);
    await request(h.app).get('/api/zones?municipality[$ne]=x').expect(400);
    await request(h.app).post('/api/zones').send({ name: 'Inventada' }).expect(404);
  } finally { await h.close(); }
});

test('perfil inicial completo, edición parcial y persistencia tras nuevo login', async () => {
  const h = await harness();
  try {
    const email = 'profile@example.com';
    const session = await login(h, email);
    assert.equal(session.user.name, null);
    assert.equal(session.user.zoneId, null);
    const zoneId = await insertZone(h);
    const header = 'Bearer ' + session.accessToken;
    await request(h.app).patch('/api/me').set('Authorization', header).send({ name: 'Ana' }).expect(400);
    const updated = await request(h.app).patch('/api/me').set('Authorization', header)
      .send({ name: '  Ana Pérez  ', zoneId }).expect(200);
    assert.equal(updated.headers['cache-control'], 'no-store');
    const user = meResponseSchema.parse(updated.body).user;
    assert.equal(user.name, 'Ana Pérez');
    assert.equal(user.zoneId, zoneId);
    const partial = await request(h.app).patch('/api/me').set('Authorization', header).send({ name: 'Ana María' }).expect(200);
    assert.equal(partial.body.user.zoneId, zoneId);
    const secondZone = await insertZone(h, 'Otra zona');
    const changed = await request(h.app).patch('/api/me').set('Authorization', header).send({ zoneId: secondZone }).expect(200);
    assert.equal(changed.body.user.name, 'Ana María');
    const again = await login(h, email);
    assert.equal(again.user.name, 'Ana María');
    assert.equal(again.user.zoneId, secondZone);
    const me = await request(h.app).get('/api/me').set('Authorization', header).expect(200);
    assert.equal(me.body.user.zoneId, secondZone);
    assert.equal(JSON.stringify(me.body).includes('coordinates'), false);
  } finally { await h.close(); }
});

test('PATCH requiere sesión, rechaza operadores/extras y no altera cuentas ajenas', async () => {
  const h = await harness();
  try {
    const a = await login(h, 'a@example.com');
    const b = await login(h, 'b@example.com');
    const zoneId = await insertZone(h);
    await request(h.app).patch('/api/me').send({ name: 'Intruso', zoneId }).expect(401);
    const header = 'Bearer ' + a.accessToken;
    await request(h.app).patch('/api/me').set('Authorization', header).send({ name: 'Usuario A', zoneId }).expect(200);
    for (const body of [
      {}, { name: ' ' }, { name: 'x' }, { name: 'x'.repeat(81) }, { name: 'Ana\nPérez' },
      { name: null }, { zoneId: null }, { zoneId: 'wrong-id' },
      { zoneId: { $ne: null } }, { $set: { name: 'Intruso' } },
      { userId: b.user.id, name: 'Intruso' }, { email: 'changed@example.com' },
      { center: { type: 'Point', coordinates: [0, 0] } }, { emailVerified: false },
    ]) {
      await request(h.app).patch('/api/me').set('Authorization', header).send(body).expect(400);
    }
    const invalidZone = await request(h.app).patch('/api/me').set('Authorization', header)
      .send({ name: 'No debe guardarse', zoneId: '000000000000000000000000' }).expect(400);
    assert.equal(invalidZone.body.error.code, 'INVALID_ZONE');
    const saved = await request(h.app).get('/api/me').set('Authorization', header).expect(200);
    assert.equal(saved.body.user.name, 'Usuario A');
    assert.equal(saved.body.user.zoneId, zoneId);
    const other = await request(h.app).get('/api/me').set('Authorization', 'Bearer ' + b.accessToken).expect(200);
    assert.equal(other.body.user.name, null);
    assert.equal(other.body.user.zoneId, null);
  } finally { await h.close(); }
});

test('cambios simultáneos de campos distintos se conservan', async () => {
  const h = await harness();
  try {
    const session = await login(h, 'parallel@example.com');
    const firstZone = await insertZone(h);
    const nextZone = await insertZone(h, 'Zona nueva');
    const header = 'Bearer ' + session.accessToken;
    await request(h.app).patch('/api/me').set('Authorization', header).send({ name: 'Inicial', zoneId: firstZone }).expect(200);
    await Promise.all([
      request(h.app).patch('/api/me').set('Authorization', header).send({ name: 'Nombre nuevo' }).expect(200),
      request(h.app).patch('/api/me').set('Authorization', header).send({ zoneId: nextZone }).expect(200),
    ]);
    const result = await request(h.app).get('/api/me').set('Authorization', header).expect(200);
    assert.equal(result.body.user.name, 'Nombre nuevo');
    assert.equal(result.body.user.zoneId, nextZone);
  } finally { await h.close(); }
});

test('PATCH de cuenta eliminada no la recrea', async () => {
  const h = await harness();
  try {
    const session = await login(h, 'deleted@example.com');
    const zoneId = await insertZone(h);
    await h.models.User.deleteOne({ _id: session.user.id });
    await request(h.app).patch('/api/me').set('Authorization', 'Bearer ' + session.accessToken)
      .send({ name: 'No recrear', zoneId }).expect(401);
    assert.equal(await h.models.User.countDocuments(), 0);
  } finally { await h.close(); }
});
