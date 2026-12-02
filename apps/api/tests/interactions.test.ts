import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { interactionResponseSchema, interactionsResponseSchema } from '@marketnear/shared';
import { chatFixture } from './chat-fixtures.js';
import { Types } from 'mongoose';
import { listingBody } from './listing-fixtures.js';

test('diez contactos simultáneos son únicos y ambos participantes ven su chat', async () => {
  const { h, seller, buyer, outsider, listingId } = await chatFixture(false);
  try {
    const responses = await Promise.all(Array.from({ length: 10 }, () =>
      request(h.app).post('/api/listings/' + listingId + '/interactions').set('Authorization', buyer.header)));
    assert.ok(responses.every(response => [200, 201].includes(response.status)));
    const ids = responses.map(response => interactionResponseSchema.parse(response.body).interaction.id);
    assert.equal(new Set(ids).size, 1);
    assert.equal(await h.models.Interaction.countDocuments({ listingId }), 1);
    for (const person of [buyer, seller]) {
      const listed = await request(h.app).get('/api/interactions').set('Authorization', person.header).expect(200);
      const body = interactionsResponseSchema.parse(listed.body);
      assert.equal(body.items.length, 1);
      assert.equal(body.items[0]!.id, ids[0]);
      assert.equal(JSON.stringify(body).includes('email'), false);
      assert.equal(JSON.stringify(body).includes('zoneId'), false);
    }
    const other = await request(h.app).get('/api/interactions').set('Authorization', outsider.header).expect(200);
    assert.equal(other.body.items.length, 0);
  } finally { await h.close(); }
});

test('listado paginado propio y límite de inicio sin duplicar', async () => {
  const { h, seller, buyer, listingId, interactionId } = await chatFixture();
  try {
    for (let i = 0; i < 2; i++) {
      const listed = await request(h.app).post('/api/listings').set('Authorization', seller.header)
        .send({ ...listingBody, title: 'Otra mesa ' + i }).expect(201);
      await request(h.app).post('/api/listings/' + listed.body.listing.id + '/interactions')
        .set('Authorization', buyer.header).expect(201);
    }
    let before = '';
    const ids = new Set<string>();
    for (let pageNo = 0; pageNo < 3; pageNo++) {
      const page = await request(h.app).get('/api/interactions?limit=1' + (before ? '&before=' + before : ''))
        .set('Authorization', buyer.header).expect(200);
      ids.add(page.body.items[0].id);
      before = page.body.nextBefore ?? '';
    }
    assert.equal(ids.size, 3);
    assert.ok(ids.has(interactionId));
    for (let i = 0; i < 17; i++) await request(h.app).post('/api/listings/' + listingId + '/interactions')
      .set('Authorization', buyer.header).expect(200);
    await request(h.app).post('/api/listings/' + listingId + '/interactions').set('Authorization', buyer.header).expect(429);
    h.advance(60_001);
    await request(h.app).post('/api/listings/' + listingId + '/interactions').set('Authorization', buyer.header).expect(200);
  } finally { await h.close(); }
});

test('cierre que gana antes del punto de aceptación impide crear interacción', async () => {
  const { h, buyer, listingId } = await chatFixture(false);
  const collection = h.models.Listing.collection;
  const original = collection.updateOne.bind(collection);
  let intercepted = false;
  const race = mock.method(collection, 'updateOne', async (...args: Parameters<typeof original>) => {
    if (!intercepted) {
      intercepted = true;
      await original({ _id: new Types.ObjectId(listingId) }, { $set: { status: 'cerrada' }, $inc: { version: 1 } }, {});
    }
    return original(...args);
  });
  try {
    await request(h.app).post('/api/listings/' + listingId + '/interactions').set('Authorization', buyer.header).expect(409);
    assert.equal(await h.models.Interaction.countDocuments(), 0);
  } finally { race.mock.restore(); await h.close(); }
});

test('autocontacto, perfil vacío, publicación cerrada, retirada e input se rechazan', async () => {
  const { h, seller, buyer, listingId } = await chatFixture(false);
  try {
    const path = '/api/listings/' + listingId + '/interactions';
    await request(h.app).post(path).expect(401);
    await request(h.app).post(path).set('Authorization', seller.header).expect(400);
    await request(h.app).post(path).set('Authorization', buyer.header).send({ sellerId: buyer.user.id }).expect(400);
    await h.auth.register({ email: 'no-profile@example.com', password: 'Clave de pruebas 2026' });
    const empty = await h.auth.verifyEmail({ email: 'no-profile@example.com', code: h.codes.get('no-profile@example.com')! });
    await request(h.app).post(path).set('Authorization', 'Bearer ' + empty.accessToken).expect(403);
    await request(h.app).patch('/api/listings/' + listingId).set('Authorization', seller.header).send({ status: 'cerrada' }).expect(200);
    await request(h.app).post(path).set('Authorization', buyer.header).expect(409);
    await request(h.app).delete('/api/listings/' + listingId).set('Authorization', seller.header).expect(204);
    await request(h.app).post(path).set('Authorization', buyer.header).expect(404);
    await request(h.app).get('/api/interactions?extra=1').set('Authorization', buyer.header).expect(400);
    await request(h.app).get('/api/interactions?limit=51').set('Authorization', buyer.header).expect(400);
    await request(h.app).post('/api/listings/bad/interactions').set('Authorization', buyer.header).expect(400);
  } finally { await h.close(); }
});

test('solo vendedor completa, repetir conserva fecha y retirar listing no elimina interacción', async () => {
  const { h, seller, buyer, outsider, listingId, interactionId } = await chatFixture();
  try {
    const path = '/api/interactions/' + interactionId + '/complete';
    await request(h.app).patch(path).set('Authorization', buyer.header).expect(403);
    await request(h.app).patch(path).set('Authorization', outsider.header).expect(404);
    const completed = await request(h.app).patch(path).set('Authorization', seller.header).expect(200);
    assert.equal(completed.body.interaction.status, 'completada');
    h.advance(10_000);
    const repeated = await request(h.app).patch(path).set('Authorization', seller.header).expect(200);
    assert.equal(repeated.body.interaction.completedAt, completed.body.interaction.completedAt);
    await request(h.app).delete('/api/listings/' + listingId).set('Authorization', seller.header).expect(204);
    const existing = await request(h.app).post('/api/listings/' + listingId + '/interactions').set('Authorization', buyer.header).expect(200);
    assert.equal(existing.body.interaction.id, interactionId);
    assert.equal(existing.body.interaction.status, 'completada');
    assert.equal(existing.body.interaction.listingAvailable, false);
    const own = await request(h.app).get('/api/interactions').set('Authorization', buyer.header).expect(200);
    assert.equal(own.body.items[0].id, interactionId);
  } finally { await h.close(); }
});
