import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { messageResponseSchema, messagesResponseSchema } from '@marketnear/shared';
import { createApp } from '../src/app.js';
import { chatFixture } from './chat-fixtures.js';
import { actor } from './listing-fixtures.js';

test('solo participantes conversan; solo autor borra y tombstone no elimina interacción', async () => {
  const { h, seller, buyer, outsider, interactionId } = await chatFixture();
  try {
    const path = '/api/interactions/' + interactionId + '/messages';
    await request(h.app).get(path).expect(401);
    await request(h.app).get(path).set('Authorization', outsider.header).expect(404);
    await request(h.app).post(path).set('Authorization', outsider.header).send({ text: 'Intrusión' }).expect(404);
    const sent = await request(h.app).post(path).set('Authorization', buyer.header).send({ text: '  ¿Sigue disponible?  ' }).expect(201);
    const message = messageResponseSchema.parse(sent.body).message;
    assert.equal(message.text, '¿Sigue disponible?');
    assert.equal(message.senderId, buyer.user.id);
    const received = await request(h.app).get(path).set('Authorization', seller.header).expect(200);
    const page = messagesResponseSchema.parse(received.body);
    assert.equal(page.messages[0]!.id, message.id);
    assert.equal(page.pollIntervalMs, 4000);
    assert.equal(JSON.stringify(page).includes('email'), false);
    assert.equal(JSON.stringify(page).includes('zoneId'), false);
    await request(h.app).delete('/api/messages/' + message.id).set('Authorization', seller.header).expect(403);
    await request(h.app).delete('/api/messages/' + message.id).set('Authorization', outsider.header).expect(404);
    await request(h.app).delete('/api/messages/' + message.id).set('Authorization', buyer.header).expect(204);
    await request(h.app).delete('/api/messages/' + message.id).set('Authorization', buyer.header).expect(204);
    const deleted = await request(h.app).get(path).query({ after: page.nextAfter, epoch: page.epoch }).set('Authorization', seller.header).expect(200);
    assert.equal(deleted.body.messages.length, 1);
    assert.equal(deleted.body.messages[0].text, null);
    assert.ok(deleted.body.messages[0].deletedAt);
    const raw = await h.models.Message.findById(message.id).select('+text').orFail();
    assert.equal(raw.text, null);
    assert.equal(await h.models.Interaction.countDocuments({ _id: interactionId }), 1);
  } finally { await h.close(); }
});

test('texto 1..500, datos estrictos y parámetros/query válidos', async () => {
  const { h, buyer, interactionId } = await chatFixture();
  try {
    const path = '/api/interactions/' + interactionId + '/messages';
    for (const body of [{}, { text: '' }, { text: '   ' }, { text: 'a'.repeat(501) },
      { text: { $ne: null } }, { text: 'hola', images: [] }, { text: 'hola', senderId: buyer.user.id },
      { text: 'Control\u001b[31m' }]) {
      await request(h.app).post(path).set('Authorization', buyer.header).send(body).expect(400);
    }
    const valid = await request(h.app).post(path).set('Authorization', buyer.header).send({ text: 'a'.repeat(500) }).expect(201);
    assert.equal(valid.body.message.text.length, 500);
    await request(h.app).post(path).set('Authorization', buyer.header).send({ text: '<b>texto plano</b>' }).expect(201);
    for (const query of ['after=invalid','limit=101','limit=0','epoch=invalid','extra=1']) {
      await request(h.app).get(path + '?' + query).set('Authorization', buyer.header).expect(400);
    }
    await request(h.app).get('/api/interactions/bad/messages').set('Authorization', buyer.header).expect(400);
    await request(h.app).delete('/api/messages/bad').set('Authorization', buyer.header).expect(400);
  } finally { await h.close(); }
});

test('reloj congelado, páginas sin pérdida y borrado antiguo después de avanzar', async () => {
  const { h, buyer, seller, interactionId } = await chatFixture();
  try {
    const path = '/api/interactions/' + interactionId + '/messages';
    const results = await Promise.all(Array.from({ length: 10 }, (_, i) =>
      request(h.app).post(path).set('Authorization', buyer.header).send({ text: 'Mensaje ' + i }).expect(201)));
    const changes = results.map(result => result.body.message.updatedAt as string);
    assert.equal(new Set(changes).size, 10);
    let after: string | null = null;
    let epoch = '';
    const ids: string[] = [];
    for (let pageNo = 0; pageNo < 6; pageNo++) {
      const query: Record<string, string> = { limit: '2' };
      if (after) query.after = after;
      if (epoch) query.epoch = epoch;
      const response = await request(h.app).get(path).query(query).set('Authorization', seller.header).expect(200);
      ids.push(...response.body.messages.map((message: { id: string }) => message.id));
      after = response.body.nextAfter;
      epoch = response.body.epoch;
      if (!response.body.hasMore) break;
    }
    assert.equal(ids.length, 10);
    assert.equal(new Set(ids).size, 10);
    await request(h.app).delete('/api/messages/' + ids[0]).set('Authorization', buyer.header).expect(204);
    const delta = await request(h.app).get(path).query({ after, epoch }).set('Authorization', seller.header).expect(200);
    assert.equal(delta.body.messages.length, 1);
    assert.equal(delta.body.messages[0].id, ids[0]);
    assert.equal(delta.body.messages[0].text, null);
    const empty = await request(h.app).get(path).query({ after: delta.body.nextAfter, epoch }).set('Authorization', seller.header).expect(200);
    assert.equal(empty.body.messages.length, 0);
    assert.equal(empty.body.nextAfter, delta.body.nextAfter);
  } finally { await h.close(); }
});

test('escritura retrasada no permite invertir commits ni adelantar cursor de polling', async () => {
  const { h, buyer, seller, interactionId } = await chatFixture();
  let announce: () => void = () => {};
  let resume: () => void = () => {};
  const entered = new Promise<void>(resolve => { announce = resolve; });
  const paused = new Promise<void>(resolve => { resume = resolve; });
  const collection = h.models.Message.collection;
  const original = collection.insertOne.bind(collection);
  let calls = 0;
  const insertion = mock.method(collection, 'insertOne', async (...args: Parameters<typeof original>) => {
    if (++calls === 1) { announce(); await paused; }
    return original(...args);
  });
  try {
    const path = '/api/interactions/' + interactionId + '/messages';
    const first = request(h.app).post(path).set('Authorization', buyer.header).send({ text: 'Primero' }).then(value => value);
    await entered;
    const second = request(h.app).post(path).set('Authorization', seller.header).send({ text: 'Segundo' }).then(value => value);
    const polled = request(h.app).get(path).set('Authorization', buyer.header).then(value => value);
    await new Promise<void>(resolve => setImmediate(resolve));
    assert.equal(calls, 1);
    resume();
    const [a, b] = await Promise.all([first, second]);
    assert.equal(a.status, 201); assert.equal(b.status, 201);
    assert.ok(a.body.message.updatedAt < b.body.message.updatedAt);
    const during = await polled;
    assert.equal(during.status, 200);
    const remaining = await request(h.app).get(path).query({
      after: during.body.nextAfter, epoch: during.body.epoch,
    }).set('Authorization', buyer.header).expect(200);
    const ids = new Set([...during.body.messages, ...remaining.body.messages].map((message: { id: string }) => message.id));
    assert.equal(ids.size, 2);
  } finally {
    resume(); insertion.mock.restore(); await h.close();
  }
});

test('epoch antiguo fuerza resincronización y otro arranque conserva cambios persistidos', async () => {
  const { h, buyer, interactionId } = await chatFixture();
  let runtime: ReturnType<typeof createApp> | undefined;
  try {
    const path = '/api/interactions/' + interactionId + '/messages';
    await request(h.app).post(path).set('Authorization', buyer.header).send({ text: 'Persistido' }).expect(201);
    const before = await request(h.app).get(path).set('Authorization', buyer.header).expect(200);
    const reset = await request(h.app).get(path).query({
      after: before.body.nextAfter, epoch: randomUUID(),
    }).set('Authorization', buyer.header).expect(200);
    assert.equal(reset.body.reset, true);
    assert.equal(reset.body.messages.length, 1);
    runtime = createApp({ config: h.config, models: h.models, storageRoot: h.storageRoot, emailSender: { async sendOtp() {} } });
    const restarted = await request(runtime.app).get(path).query({
      after: before.body.nextAfter, epoch: before.body.epoch,
    }).set('Authorization', buyer.header).expect(200);
    assert.equal(restarted.body.reset, true);
    assert.notEqual(restarted.body.epoch, before.body.epoch);
    const newMessage = await request(runtime.app).post(path).set('Authorization', buyer.header).send({ text: 'Tras reinicio' }).expect(201);
    assert.ok(newMessage.body.message.updatedAt > before.body.nextAfter);
  } finally { runtime?.close(); await h.close(); }
});

test('chat permanece tras completar, retirar listing y borrar todos los textos', async () => {
  const { h, seller, buyer, listingId, interactionId } = await chatFixture();
  try {
    const path = '/api/interactions/' + interactionId + '/messages';
    await request(h.app).patch('/api/interactions/' + interactionId + '/complete').set('Authorization', seller.header).expect(200);
    await request(h.app).delete('/api/listings/' + listingId).set('Authorization', seller.header).expect(204);
    await h.models.User.updateOne({ _id: buyer.user.id }, { $set: { name: null, zoneId: null } });
    const sent = await request(h.app).post(path).set('Authorization', buyer.header).send({ text: 'Coordinar después' }).expect(201);
    await request(h.app).delete('/api/messages/' + sent.body.message.id).set('Authorization', buyer.header).expect(204);
    const rows = await request(h.app).get(path).set('Authorization', seller.header).expect(200);
    assert.equal(rows.body.messages.length, 1);
    assert.equal(rows.body.messages[0].text, null);
    assert.equal(await h.models.Interaction.countDocuments({ _id: interactionId, status: 'completada' }), 1);
    await request(h.app).post('/api/listings/' + listingId + '/interactions').set('Authorization', buyer.header).expect(200);
  } finally { await h.close(); }
});

test('límite de envío y borrado por usuario, reset de ventana y Retry-After', async () => {
  const { h, buyer, interactionId } = await chatFixture();
  try {
    const path = '/api/interactions/' + interactionId + '/messages';
    let messageId = '';
    for (let i = 0; i < 30; i++) {
      const response = await request(h.app).post(path).set('Authorization', buyer.header).send({ text: 'Mensaje ' + i }).expect(201);
      messageId = response.body.message.id;
    }
    const limited = await request(h.app).post(path).set('Authorization', buyer.header).send({ text: 'Demasiados' }).expect(429);
    assert.ok(Number(limited.headers['retry-after']) > 0);
    h.advance(60_001);
    await request(h.app).post(path).set('Authorization', buyer.header).send({ text: 'Nueva ventana' }).expect(201);
    for (let i = 0; i < 60; i++) await request(h.app).delete('/api/messages/' + messageId).set('Authorization', buyer.header).expect(204);
    await request(h.app).delete('/api/messages/' + messageId).set('Authorization', buyer.header).expect(429);
  } finally { await h.close(); }
});

test('límite IP no se evade con otro usuario/X-Forwarded-For y lectura tiene cuota propia', async () => {
  const { h, seller, buyer, outsider, listingId, interactionId } = await chatFixture();
  try {
    const third = await request(h.app).post('/api/listings/' + listingId + '/interactions').set('Authorization', outsider.header).expect(201);
    for (const [person, id] of [[seller, interactionId], [buyer, interactionId], [outsider, third.body.interaction.id]] as const) {
      for (let i = 0; i < 30; i++) await request(h.app).post('/api/interactions/' + id + '/messages')
        .set('Authorization', person.header).send({ text: 'Mensaje ' + i }).expect(201);
    }
    const fourth = await actor(h, 'fourth@example.com', seller.zoneId);
    const fourthThread = await request(h.app).post('/api/listings/' + listingId + '/interactions').set('Authorization', fourth.header).expect(201);
    await request(h.app).post('/api/interactions/' + fourthThread.body.interaction.id + '/messages')
      .set('Authorization', fourth.header).set('X-Forwarded-For', '8.8.8.8').send({ text: 'Otro usuario' }).expect(429);
    h.advance(60_001);
    const path = '/api/interactions/' + interactionId + '/messages';
    for (let i = 0; i < 120; i++) await request(h.app).get(path).set('Authorization', buyer.header).expect(200);
    await request(h.app).get(path).set('Authorization', buyer.header).expect(429);
    await request(h.app).get(path).set('Authorization', seller.header).expect(200);
    h.advance(60_001);
    await request(h.app).get(path).set('Authorization', buyer.header).expect(200);
  } finally { await h.close(); }
});

test('fallo de guardado libera cola y no adelanta nextAfter', async () => {
  const { h, buyer, interactionId } = await chatFixture();
  const fail = mock.method(h.models.Message.collection, 'insertOne', async () => { throw new Error('internal write detail'); });
  try {
    const path = '/api/interactions/' + interactionId + '/messages';
    const failed = await request(h.app).post(path).set('Authorization', buyer.header).send({ text: 'Fallará' }).expect(500);
    assert.equal(JSON.stringify(failed.body).includes('internal write'), false);
    fail.mock.restore();
    const empty = await request(h.app).get(path).set('Authorization', buyer.header).expect(200);
    assert.equal(empty.body.nextAfter, null);
    assert.deepEqual(empty.body.messages, []);
    await request(h.app).post(path).set('Authorization', buyer.header).send({ text: 'Reintento' }).expect(201);
    assert.equal(await h.models.Message.countDocuments(), 1);
  } finally { fail.mock.restore(); await h.close(); }
});
