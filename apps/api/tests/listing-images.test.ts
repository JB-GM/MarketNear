import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import sharp from 'sharp';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { harness, type Harness } from './helpers.js';
import { actor, listingBody } from './listing-fixtures.js';

const picture = () => sharp({ create: { width: 20, height: 30, channels: 3, background: '#bb8844' } }).png().toBuffer();
async function setup() {
  const h = await harness();
  const owner = await actor(h, 'photo-owner@example.com');
  const result = await request(h.app).post('/api/listings').set('Authorization', owner.header).send(listingBody).expect(201);
  return { h, owner, id: result.body.listing.id as string, path: '/api/listings/' + result.body.listing.id };
}
async function files(h: Harness, area = 'published') {
  return readdir(join(h.storageRoot, area)).catch(error => {
    if (error.code === 'ENOENT') return [] as string[];
    throw error;
  });
}

test('imagen real se recodifica con nombre aleatorio, sin EXIF; extensión/MIME no mandan', async () => {
  const { h, owner, path } = await setup();
  try {
    const original = await sharp({ create: { width: 2000, height: 30, channels: 3, background: '#aa3344' } })
      .withExif({ IFD0: { Artist: 'GPS private marker' } }).png().toBuffer();
    assert.ok((await sharp(original).metadata()).exif);
    const response = await request(h.app).post(path + '/images').set('Authorization', owner.header)
      .attach('images', original, { filename: '../../private.jpg', contentType: 'image/jpeg' }).expect(201);
    const url = response.body.listing.images[0] as string;
    assert.match(url, /^\/uploads\/[a-f0-9-]{36}\.webp$/);
    const image = await request(h.app).get(url).expect(200);
    assert.match(image.headers['content-type'] ?? '', /image\/webp/);
    assert.equal(image.headers['cross-origin-resource-policy'], 'cross-origin');
    const metadata = await sharp(image.body as Buffer).metadata();
    assert.equal(metadata.format, 'webp');
    assert.equal(metadata.exif, undefined);
    assert.equal(metadata.xmp, undefined);
    assert.equal(metadata.icc, undefined);
    assert.ok(metadata.width! <= 1600 && metadata.height! <= 1600);
    assert.deepEqual(await files(h, 'staging'), []);
    await request(h.app).get('/uploads/staging').expect(404);
  } finally { await h.close(); }
});

test('tres formatos válidos; máximo tres totales y retirada física de fotos', async () => {
  const { h, owner, path, id } = await setup();
  try {
    const png = await picture();
    const jpeg = await sharp(png).jpeg().toBuffer();
    const webp = await sharp(png).webp().toBuffer();
    const response = await request(h.app).post(path + '/images').set('Authorization', owner.header)
      .attach('images', png, 'a.png').attach('images', jpeg, 'b.jpg').attach('images', webp, 'c.webp').expect(201);
    const images = response.body.listing.images as string[];
    assert.equal(images.length, 3);
    await request(h.app).post(path + '/images').set('Authorization', owner.header).attach('images', png, 'extra.png').expect(409);
    await request(h.app).patch(path).set('Authorization', owner.header).send({ images: images.slice(1) }).expect(200);
    await request(h.app).get(images[0]!).expect(404);
    assert.equal((await files(h)).length, 2);
    await request(h.app).delete(path).set('Authorization', owner.header).expect(204);
    assert.equal((await files(h)).length, 0);
    const tombstone = await h.models.Listing.findById(id).select('+deletedAt').orFail();
    assert.ok(tombstone.deletedAt);
    assert.equal(tombstone.images.length, 0);
  } finally { await h.close(); }
});

test('archivo falso/corrupto/lote parcialmente inválido no publica ni deja temporales', async () => {
  const { h, owner, path } = await setup();
  try {
    const png = await picture();
    for (const invalid of [
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
      png.subarray(0, Math.max(16, png.length - 20)),
      Buffer.from('GIF89aabcdef'),
    ]) {
      await request(h.app).post(path + '/images').set('Authorization', owner.header)
        .attach('images', png, 'valid.png').attach('images', invalid, { filename: 'fake.png', contentType: 'image/png' }).expect(415);
      assert.deepEqual(await files(h), []);
      assert.deepEqual(await files(h, 'staging'), []);
    }
    const row = await request(h.app).get(path).set('Authorization', owner.header).expect(200);
    assert.deepEqual(row.body.listing.images, []);
  } finally { await h.close(); }
});

test('límites 2MiB/archivo, cuatro archivos, campos extra y píxeles se rechazan', async () => {
  const { h, owner, path } = await setup();
  try {
    const png = await picture();
    await request(h.app).post(path + '/images').set('Authorization', owner.header)
      .attach('images', Buffer.alloc(2 * 1024 * 1024 + 1), 'big.png').expect(413);
    await request(h.app).post(path + '/images').set('Authorization', owner.header)
      .attach('images', png, '1.png').attach('images', png, '2.png')
      .attach('images', png, '3.png').attach('images', png, '4.png').expect(400);
    await request(h.app).post(path + '/images').set('Authorization', owner.header)
      .field('extra', 'bad').attach('images', png, '1.png').expect(400);
    await request(h.app).post(path + '/images').set('Authorization', owner.header).send({}).expect(400);
    const hugePixels = await sharp({ create: { width: 5000, height: 4000, channels: 3, background: 'white' } }).png().toBuffer();
    await request(h.app).post(path + '/images').set('Authorization', owner.header).attach('images', hugePixels, 'pixels.png').expect(415);
    const animated = await sharp(Buffer.concat([Buffer.alloc(12, 255), Buffer.alloc(12, 0)]), {
      raw: { width: 2, height: 4, channels: 3, pageHeight: 2 },
    }).webp({ loop: 0, delay: [100, 100] }).toBuffer();
    assert.equal((await sharp(animated).metadata()).pages, 2);
    await request(h.app).post(path + '/images').set('Authorization', owner.header).attach('images', animated, 'animated.webp').expect(415);
    const exactLimit = Buffer.concat([png, Buffer.alloc(2 * 1024 * 1024 - png.length)]);
    await request(h.app).post(path + '/images').set('Authorization', owner.header).attach('images', exactLimit, 'exact.png').expect(201);
    await request(h.app).patch(path).set('Authorization', owner.header).send({ images: [] }).expect(200);
    assert.deepEqual(await files(h), []);
    assert.deepEqual(await files(h, 'staging'), []);
  } finally { await h.close(); }
});

test('permisos y publicación cerrada se verifican antes de escribir archivos', async () => {
  const { h, owner, path } = await setup();
  try {
    const other = await actor(h, 'photo-other@example.com', owner.zoneId);
    const png = await picture();
    await request(h.app).post(path + '/images').attach('images', png, 'a.png').expect(401);
    await request(h.app).post(path + '/images').set('Authorization', other.header).attach('images', png, 'a.png').expect(403);
    assert.deepEqual(await files(h, 'staging'), []);
    assert.deepEqual(await files(h), []);
    await request(h.app).patch(path).set('Authorization', owner.header).send({ status: 'cerrada' }).expect(200);
    await request(h.app).post(path + '/images').set('Authorization', owner.header).attach('images', png, 'a.png').expect(409);
    assert.deepEqual(await files(h), []);
  } finally { await h.close(); }
});

test('dos cargas concurrentes no superan tres ni conservan salidas rechazadas', async () => {
  const { h, owner, path } = await setup();
  try {
    const png = await picture();
    const responses = await Promise.all(Array.from({ length: 2 }, () =>
      request(h.app).post(path + '/images').set('Authorization', owner.header)
        .attach('images', png, 'a.png').attach('images', png, 'b.png')));
    assert.deepEqual(responses.map(response => response.status).sort(), [201, 409]);
    const row = await request(h.app).get(path).set('Authorization', owner.header).expect(200);
    assert.equal(row.body.listing.images.length, 2);
    assert.equal((await files(h)).length, 2);
    assert.deepEqual(await files(h, 'staging'), []);
  } finally { await h.close(); }
});

test('fallo de persistencia limpia salidas; fallo posterior al commit conserva archivos referenciados', async () => {
  const { h, owner, path } = await setup();
  try {
    const png = await picture();
    const failingWrite = mock.method(h.models.Listing, 'findOneAndUpdate', () => { throw new Error('internal database detail'); });
    try {
      const failed = await request(h.app).post(path + '/images').set('Authorization', owner.header).attach('images', png, 'a.png').expect(500);
      assert.equal(JSON.stringify(failed.body).includes('internal database'), false);
      assert.deepEqual(await files(h), []);
    } finally { failingWrite.mock.restore(); }
    const failingRead = mock.method(h.models.Zone, 'find', () => { throw new Error('internal serialization detail'); });
    try {
      await request(h.app).post(path + '/images').set('Authorization', owner.header).attach('images', png, 'a.png').expect(500);
    } finally { failingRead.mock.restore(); }
    const row = await request(h.app).get(path).set('Authorization', owner.header).expect(200);
    assert.equal(row.body.listing.images.length, 1);
    assert.equal((await files(h)).length, 1);
    await request(h.app).get(row.body.listing.images[0]).expect(200);
    assert.deepEqual(await files(h, 'staging'), []);
  } finally { await h.close(); }
});
