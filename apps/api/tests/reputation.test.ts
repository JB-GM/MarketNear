import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { Types } from 'mongoose';
import { reviewResponseSchema, reviewsResponseSchema, reportResponseSchema } from '@marketnear/shared';
import { chatFixture } from './chat-fixtures.js';
import { actor } from './listing-fixtures.js';

test('reseñas requieren participante y completar; destinatario nunca viene del cliente', async () => {
  const { h, seller, buyer, outsider, interactionId } = await chatFixture();
  const path = '/api/interactions/' + interactionId + '/reviews';
  try {
    await request(h.app).post(path).send({ rating: 5 }).expect(401);
    await request(h.app).post(path).set('Authorization', outsider.header).send({ rating: 5 }).expect(404);
    await request(h.app).post(path).set('Authorization', buyer.header).send({ rating: 5 }).expect(409);
    await request(h.app).patch('/api/interactions/' + interactionId + '/complete').set('Authorization', seller.header).expect(200);
    const bad = [0, 6, 1.5, '5', null, { $gt: 0 }];
    for (const rating of bad) await request(h.app).post(path).set('Authorization', buyer.header).send({ rating }).expect(400);
    h.advance(60_001); // Separar validación de contenido de la prueba específica de cuota.
    for (const body of [{ rating: 5, targetId: outsider.user.id }, { rating: 5, authorId: seller.user.id },
      { rating: 5, comment: null }, { rating: 5, comment: 'x'.repeat(301) }, { rating: 5, comment: 'a\u001bb' }]) {
      await request(h.app).post(path).set('Authorization', buyer.header).send(body).expect(400);
    }
    h.advance(60_001);
    await request(h.app).post(path + '?x=1').set('Authorization', buyer.header).send({ rating: 5 }).expect(400);
    await request(h.app).post('/api/interactions/bad/reviews').set('Authorization', buyer.header).send({ rating: 5 }).expect(400);
    await request(h.app).post('/api/interactions/' + new Types.ObjectId() + '/reviews')
      .set('Authorization', buyer.header).send({ rating: 5 }).expect(404);
    const saved = await request(h.app).post(path).set('Authorization', buyer.header).send({ rating: 5 }).expect(201);
    assert.equal(saved.body.review.targetId, seller.user.id);
  } finally { await h.close(); }
});

test('diez reseñas simultáneas únicas, reintento idéntico200 y distinto409; bilateral', async () => {
  const { h, seller, buyer, interactionId } = await chatFixture();
  const path = '/api/interactions/' + interactionId + '/reviews';
  try {
    await request(h.app).patch('/api/interactions/' + interactionId + '/complete').set('Authorization', seller.header).expect(200);
    const results = await Promise.all(Array.from({ length: 10 }, () => request(h.app).post(path)
      .set('Authorization', buyer.header).send({ rating: 4, comment: ' Bien ' })));
    assert.equal(results.filter(r => r.status === 201).length, 1);
    assert.ok(results.every(r => [200, 201].includes(r.status)));
    const ids = results.map(r => reviewResponseSchema.parse(r.body).review.id);
    assert.equal(new Set(ids).size, 1);
    h.advance(60_001);
    await request(h.app).post(path).set('Authorization', buyer.header).send({ rating: 4, comment: 'Bien' }).expect(200);
    const conflict = await request(h.app).post(path).set('Authorization', buyer.header).send({ rating: 1 }).expect(409);
    assert.equal(conflict.body.error.code, 'REVIEW_EXISTS');
    const other = await request(h.app).post(path).set('Authorization', seller.header).send({ rating: 5, comment: '  ' }).expect(201);
    assert.equal(other.body.review.targetId, buyer.user.id);
    assert.equal(other.body.review.comment, null);
    await request(h.app).post(path).set('Authorization', seller.header).send({ rating: 5 }).expect(200);
    const rows = await h.models.Review.find().lean();
    assert.equal(rows.length, 2);
    assert.equal(rows.find(row => row.authorId.toString() === buyer.user.id)!.rating, 4);
  } finally { await h.close(); }
});

test('reseñas paginadas, promedio global, nombres y privacidad; vacío y consultas inválidas', async () => {
  const { h, seller, buyer, outsider, interactionId } = await chatFixture();
  try {
    const target = '/api/users/' + seller.user.id + '/reviews';
    await request(h.app).get(target).expect(401);
    const empty = reviewsResponseSchema.parse((await request(h.app).get(target).set('Authorization', buyer.header).expect(200)).body);
    assert.deepEqual(empty.summary, { count: 0, averageRating: null });
    assert.deepEqual(empty.items, []);
    assert.equal(empty.nextBefore, null);
    const author2 = await actor(h, 'review-second@example.com', seller.zoneId);
    for (const [person, rating] of [[buyer, 5], [outsider, 4], [author2, 1]] as const) {
      const contact = person === buyer ? interactionId : (await request(h.app).post('/api/listings/' +
        (await h.models.Interaction.findById(interactionId).lean())!.listingId + '/interactions')
        .set('Authorization', person.header).expect(201)).body.interaction.id as string;
      await request(h.app).patch('/api/interactions/' + contact + '/complete').set('Authorization', seller.header).expect(200);
      await request(h.app).post('/api/interactions/' + contact + '/reviews').set('Authorization', person.header)
        .send({ rating, comment: 'Texto <b>plano</b>\ncon salto' }).expect(201);
    }
    await h.models.User.updateOne({ _id: buyer.user.id }, { $set: { name: 'Nombre actual' } });
    const ids = new Set<string>();
    let before = '';
    let currentNameFound = false;
    for (let i = 0; i < 3; i++) {
      const res = await request(h.app).get(target + '?limit=1' + (before ? '&before=' + before : '')).set('Authorization', buyer.header).expect(200);
      const page = reviewsResponseSchema.parse(res.body);
      assert.deepEqual(page.summary, { count: 3, averageRating: 3.33 });
      assert.equal(page.user.id, seller.user.id);
      ids.add(page.items[0]!.id);
      if (page.items[0]!.author.id === buyer.user.id) { assert.equal(page.items[0]!.author.name, 'Nombre actual'); currentNameFound = true; }
      for (const privateKey of ['interactionId', 'listingId', 'email', 'zoneId', 'coordinates']) assert.equal(JSON.stringify(page).includes(privateKey), false);
      before = page.nextBefore ?? '';
      assert.equal(Boolean(before), i < 2);
    }
    assert.equal(ids.size, 3); assert.ok(currentNameFound);
    for (const query of ['limit=0', 'limit=51', 'limit=1&limit=2', 'before=bad', 'targetId[$ne]=x', 'other=1']) {
      await request(h.app).get(target + '?' + query).set('Authorization', buyer.header).expect(400);
    }
    await request(h.app).get('/api/users/bad/reviews').set('Authorization', buyer.header).expect(400);
    await request(h.app).get('/api/users/' + new Types.ObjectId() + '/reviews').set('Authorization', buyer.header).expect(404);
  } finally { await h.close(); }
});

test('reportes únicos privados; primer motivo persiste y no altera publicación', async () => {
  const { h, seller, buyer, outsider, listingId } = await chatFixture();
  const path = '/api/listings/' + listingId + '/reports';
  try {
    await request(h.app).post(path).send({ reason: 'spam' }).expect(401);
    await request(h.app).post(path).set('Authorization', seller.header).send({ reason: 'spam' }).expect(400);
    const results = await Promise.all(Array.from({ length: 10 }, () => request(h.app).post(path)
      .set('Authorization', buyer.header).send({ reason: 'spam' })));
    assert.equal(results.filter(r => r.status === 201).length, 1);
    assert.ok(results.every(r => [200, 201].includes(r.status)));
    results.forEach(r => assert.deepEqual(reportResponseSchema.parse(r.body), { message: 'Reporte recibido.' }));
    h.advance(60_001);
    await request(h.app).post(path).set('Authorization', buyer.header).send({ reason: 'fraude' }).expect(200);
    assert.equal(await h.models.Report.countDocuments(), 1);
    assert.equal((await h.models.Report.findOne().lean())!.reason, 'spam');
    assert.equal((await h.models.Listing.findById(listingId).lean())!.status, 'activa');
    await request(h.app).patch('/api/listings/' + listingId).set('Authorization', seller.header).send({ status: 'cerrada' }).expect(200);
    await request(h.app).post(path).set('Authorization', outsider.header).send({ reason: 'otro' }).expect(201);
    await request(h.app).get(path).set('Authorization', seller.header).expect(404);
    await request(h.app).get('/api/reports').set('Authorization', seller.header).expect(404);
  } finally { await h.close(); }
});

test('reportes validan motivos, identidades y queries; retiro conserva y solo permite repetir', async () => {
  const { h, seller, buyer, outsider, listingId, interactionId } = await chatFixture();
  const path = '/api/listings/' + listingId + '/reports';
  try {
    for (const body of [{}, { reason: 'invalido' }, { reason: { $ne: null } }, { reason: 'spam', reporterId: seller.user.id },
      { reason: 'spam', comment: 'libre' }, { reason: 'spam', listingId }]) {
      await request(h.app).post(path).set('Authorization', buyer.header).send(body).expect(400);
    }
    await request(h.app).post(path + '?reason=spam').set('Authorization', buyer.header).send({ reason: 'spam' }).expect(400);
    await request(h.app).post('/api/listings/bad/reports').set('Authorization', buyer.header).send({ reason: 'spam' }).expect(400);
    await request(h.app).post('/api/listings/' + new Types.ObjectId() + '/reports').set('Authorization', buyer.header).send({ reason: 'spam' }).expect(404);
    await request(h.app).post(path).set('Authorization', buyer.header).send({ reason: 'contenido_inapropiado' }).expect(201);
    await request(h.app).patch('/api/interactions/' + interactionId + '/complete').set('Authorization', seller.header).expect(200);
    await request(h.app).delete('/api/listings/' + listingId).set('Authorization', seller.header).expect(204);
    await h.models.User.updateOne({ _id: buyer.user.id }, { $set: { name: null, zoneId: null } });
    h.advance(60_001);
    await request(h.app).post(path).set('Authorization', buyer.header).send({ reason: 'otro' }).expect(200);
    await request(h.app).post(path).set('Authorization', outsider.header).send({ reason: 'spam' }).expect(404);
    await request(h.app).post('/api/interactions/' + interactionId + '/reviews').set('Authorization', buyer.header).send({ rating: 5 }).expect(201);
    const res = await request(h.app).get('/api/users/' + seller.user.id + '/reviews').set('Authorization', buyer.header).expect(200);
    assert.equal(res.body.items.length, 1);
    assert.equal(res.body.items[0].author.name, 'Usuario');
    assert.equal(await h.models.Report.countDocuments(), 1);
  } finally { await h.close(); }
});

test('fallos de almacenamiento no confirman éxito y reintentar no duplica', async () => {
  const { h, seller, buyer, listingId, interactionId } = await chatFixture();
  try {
    await request(h.app).patch('/api/interactions/' + interactionId + '/complete').set('Authorization', seller.header).expect(200);
    for (const [model, path, body] of [
      [h.models.Review, '/api/interactions/' + interactionId + '/reviews', { rating: 5 }],
      [h.models.Report, '/api/listings/' + listingId + '/reports', { reason: 'spam' }],
    ] as const) {
      const failure = mock.method(model.collection, 'findOneAndUpdate', async () => { throw new Error('secret mongo failure'); });
      try {
        const res = await request(h.app).post(path).set('Authorization', buyer.header).send(body).expect(500);
        assert.equal(res.body.error.code, 'INTERNAL_ERROR');
        assert.equal(JSON.stringify(res.body).includes('secret'), false);
      } finally { failure.mock.restore(); }
      await request(h.app).post(path).set('Authorization', buyer.header).send(body).expect(201);
      assert.equal(await model.countDocuments(), 1);
    }
  } finally { await h.close(); }
});

test('límites usuario de reseñas/reportes/lectura y recuperación temporal', async () => {
  const { h, seller, buyer, listingId, interactionId } = await chatFixture();
  try {
    await request(h.app).patch('/api/interactions/' + interactionId + '/complete').set('Authorization', seller.header).expect(200);
    const writePaths = [
      ['/api/interactions/' + interactionId + '/reviews', { rating: 5 }],
      ['/api/listings/' + listingId + '/reports', { reason: 'spam' }],
    ] as const;
    for (const [path, body] of writePaths) {
      for (let i = 0; i < 10; i++) await request(h.app).post(path).set('Authorization', buyer.header).send(body).expect(i === 0 ? 201 : 200);
      const blocked = await request(h.app).post(path).set('Authorization', buyer.header).send(body).expect(429);
      assert.ok(blocked.headers['retry-after']);
      h.advance(60_001);
      await request(h.app).post(path).set('Authorization', buyer.header).send(body).expect(200);
    }
    const get = '/api/users/' + seller.user.id + '/reviews';
    for (let i = 0; i < 60; i++) await request(h.app).get(get).set('Authorization', buyer.header).expect(200);
    await request(h.app).get(get).set('Authorization', buyer.header).expect(429);
    h.advance(60_001);
    await request(h.app).get(get).set('Authorization', buyer.header).expect(200);
  } finally { await h.close(); }
});

test('límites IP compartidos entre cuentas y escritura/lectura sin confiar en cabeceras', async () => {
  const { h, seller, buyer, outsider, listingId } = await chatFixture();
  try {
    const fourth = await actor(h, 'review-fourth@example.com', seller.zoneId);
    const path = '/api/listings/' + listingId + '/reports';
    for (const person of [seller, buyer, outsider]) {
      for (let i = 0; i < 10; i++) {
        await request(h.app).post(path).set('Authorization', person.header).send({ reason: 'invalid' }).expect(400);
        await request(h.app).post('/api/interactions/' + new Types.ObjectId() + '/reviews')
          .set('Authorization', person.header).send({ rating: 5 }).expect(404);
      }
    }
    await request(h.app).post(path).set('Authorization', fourth.header).set('X-Forwarded-For', '8.8.8.8').send({ reason: 'spam' }).expect(429);
    h.advance(60_001);
    const get = '/api/users/' + seller.user.id + '/reviews';
    for (const person of [buyer, outsider]) for (let i = 0; i < 60; i++) {
      await request(h.app).get(get).set('Authorization', person.header).expect(200);
    }
    await request(h.app).get(get).set('Authorization', fourth.header).set('X-Forwarded-For', '8.8.8.8').expect(429);
  } finally { await h.close(); }
});
