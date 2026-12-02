import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { listingResponseSchema, listingFeedResponseSchema } from '@marketnear/shared';
import { harness } from './helpers.js';
import { actor, listingBody } from './listing-fixtures.js';

test('CRUD propio, cierre, mine, precio preservado y rechazo de otro dueño', async () => {
  const h = await harness();
  try {
    const a = await actor(h, 'owner@example.com');
    const b = await actor(h, 'other@example.com', a.zoneId);
    const created = await request(h.app).post('/api/listings').set('Authorization', a.header).send(listingBody).expect(201);
    const item = listingResponseSchema.parse(created.body).listing;
    assert.equal(item.sellerId, a.user.id);
    assert.equal(item.distanceBucket, '<1km');
    const path = '/api/listings/' + item.id;
    await request(h.app).get(path).set('Authorization', b.header).expect(200);
    await request(h.app).patch(path).set('Authorization', b.header).send({ title: 'No debe cambiar' }).expect(403);
    await request(h.app).delete(path).set('Authorization', b.header).expect(403);
    const patch = await request(h.app).patch(path).set('Authorization', a.header).send({ title: 'Mesa cambiada' }).expect(200);
    assert.equal(patch.body.listing.price, 350);
    await request(h.app).patch(path).set('Authorization', a.header).send({ status: 'cerrada' }).expect(200);
    const general = await request(h.app).get('/api/listings').set('Authorization', a.header).expect(200);
    assert.equal(general.body.items.length, 0);
    const mine = await request(h.app).get('/api/listings?mine=true&status=cerrada').set('Authorization', a.header).expect(200);
    assert.equal(mine.body.items[0].id, item.id);
    await request(h.app).get(path).set('Authorization', a.header).expect(200);
    await request(h.app).delete(path).set('Authorization', a.header).expect(204);
    await request(h.app).get(path).set('Authorization', a.header).expect(404);
    const deleted = await request(h.app).get('/api/listings?mine=true').set('Authorization', a.header).expect(200);
    assert.equal(deleted.body.items.length, 0);
  } finally { await h.close(); }
});

test('sesión/perfil obligatorios, validación y price null; no URLs arbitrarias', async () => {
  const h = await harness();
  try {
    await request(h.app).get('/api/listings').expect(401);
    await h.auth.register({ email: 'empty@example.com', password: 'Clave de pruebas 2026' });
    const empty = await h.auth.verifyEmail({ email: 'empty@example.com', code: h.codes.get('empty@example.com')! });
    await request(h.app).post('/api/listings').set('Authorization', 'Bearer ' + empty.accessToken).send(listingBody).expect(403);
    const a = await actor(h, 'valid@example.com');
    for (const body of [
      { ...listingBody, title: 'ab' }, { ...listingBody, description: 'corta' },
      { ...listingBody, price: -1 }, { ...listingBody, category: 'inventada' },
      { ...listingBody, sellerId: empty.user.id }, { ...listingBody, images: ['https://evil.test/x.jpg'] },
      { ...listingBody, zoneId: { $ne: null } }, { ...listingBody, zoneId: '000000000000000000000000' },
    ]) await request(h.app).post('/api/listings').set('Authorization', a.header).send(body).expect(400);
    const body = { type: 'servicio', category: 'servicios', title: 'Reparación local',
      description: 'Reparaciones de equipo en la zona.', zoneId: a.zoneId.toUpperCase() };
    const created = await request(h.app).post('/api/listings').set('Authorization', a.header).send(body).expect(201);
    const path = '/api/listings/' + created.body.listing.id;
    assert.equal(created.body.listing.price, null);
    await request(h.app).patch(path).set('Authorization', a.header).send({}).expect(400);
    await request(h.app).patch(path).set('Authorization', a.header).send({ images: ['/uploads/00000000-0000-0000-0000-000000000000.webp'] }).expect(400);
    await request(h.app).get('/api/listings/not-an-id').set('Authorization', a.header).expect(400);
    for (const query of ['limit=0','limit=51','status=cerrada','q[$ne]=x','distance=1km','extra=true']) {
      await request(h.app).get('/api/listings?' + query).set('Authorization', a.header).expect(400);
    }
  } finally { await h.close(); }
});

test('feed literal y páginas estables, cursor ligado a usuario/filtros/zona', async () => {
  const h = await harness();
  try {
    const a = await actor(h, 'pages@example.com');
    const b = await actor(h, 'pages-other@example.com', a.zoneId);
    for (let i = 0; i < 7; i++) {
      await request(h.app).post('/api/listings').set('Authorization', a.header)
        .send({ ...listingBody, title: 'Mesa (oferta) ' + i }).expect(201);
    }
    await request(h.app).post('/api/listings').set('Authorization', a.header)
      .send({ ...listingBody, type: 'servicio', category: 'servicios', title: 'Montaje de mesa' }).expect(201);
    const prefix = '/api/listings?limit=2&category=hogar&type=articulo&distance=' + encodeURIComponent('<1km') + '&q=' + encodeURIComponent('(oferta)');
    let url = prefix;
    const ids: string[] = [];
    let firstCursor = '';
    for (let i = 0; i < 5; i++) {
      const page = await request(h.app).get(url).set('Authorization', a.header).expect(200);
      const result = listingFeedResponseSchema.parse(page.body);
      ids.push(...result.items.map(item => item.id));
      assert.equal(JSON.stringify(page.body).includes('coordinates'), false);
      assert.equal(JSON.stringify(page.body).includes('zoneId'), false);
      assert.equal(JSON.stringify(page.body).includes('email'), false);
      if (!result.nextCursor) break;
      if (!firstCursor) firstCursor = result.nextCursor;
      url = prefix + '&cursor=' + encodeURIComponent(result.nextCursor);
    }
    assert.equal(ids.length, 7);
    assert.equal(new Set(ids).size, 7);
    await request(h.app).get(prefix + '&cursor=' + firstCursor).set('Authorization', b.header).expect(400);
    await request(h.app).get('/api/listings?limit=2&cursor=' + firstCursor).set('Authorization', a.header).expect(400);
    const forged = firstCursor.slice(0, -1) + (firstCursor.endsWith('0') ? '1' : '0');
    await request(h.app).get(prefix + '&cursor=' + forged).set('Authorization', a.header).expect(400);
    const noRegex = await request(h.app).get('/api/listings?q=' + encodeURIComponent('.*')).set('Authorization', a.header).expect(200);
    assert.equal(noRegex.body.items.length, 0);
    const zone = await h.models.Zone.create({ name: 'Cambio de zona', municipality: 'Prueba', center: { type: 'Point', coordinates: [0, 0.01] } });
    await request(h.app).patch('/api/me').set('Authorization', a.header).send({ zoneId: zone.id }).expect(200);
    await request(h.app).get(prefix + '&cursor=' + firstCursor).set('Authorization', a.header).expect(400);
  } finally { await h.close(); }
});

test('distancia filtra zonas antes de paginar y zona publicada no cambia con perfil', async () => {
  const h = await harness();
  try {
    const viewer = await actor(h, 'viewer@example.com');
    const near = await h.models.Zone.create({ name: 'Cercana', municipality: 'Prueba', center: { type: 'Point', coordinates: [0, 0.018] } });
    const far = await h.models.Zone.create({ name: 'Lejana', municipality: 'Prueba', center: { type: 'Point', coordinates: [0, 1] } });
    const seller = await actor(h, 'seller@example.com', far.id);
    const nearIds: string[] = [];
    for (let i = 0; i < 3; i++) {
      const created = await request(h.app).post('/api/listings').set('Authorization', seller.header)
        .send({ ...listingBody, zoneId: near.id }).expect(201);
      nearIds.push(created.body.listing.id);
    }
    for (let i = 0; i < 4; i++) await request(h.app).post('/api/listings').set('Authorization', seller.header).send(listingBody).expect(201);
    const result = await request(h.app).get('/api/listings?limit=2&distance=1-3km').set('Authorization', viewer.header).expect(200);
    assert.equal(result.body.items.length, 2);
    assert.ok(result.body.items.every((x: { id: string }) => nearIds.includes(x.id)));
    const next = await request(h.app).get('/api/listings?limit=2&distance=1-3km&cursor=' + result.body.nextCursor).set('Authorization', viewer.header).expect(200);
    assert.equal(next.body.items.length, 1);
    await request(h.app).patch('/api/me').set('Authorization', seller.header).send({ zoneId: viewer.zoneId }).expect(200);
    const detail = await request(h.app).get('/api/listings/' + nearIds[0]).set('Authorization', viewer.header).expect(200);
    assert.equal(detail.body.listing.zoneName, 'Cercana');
    assert.equal(detail.body.listing.distanceBucket, '1-3km');
  } finally { await h.close(); }
});

