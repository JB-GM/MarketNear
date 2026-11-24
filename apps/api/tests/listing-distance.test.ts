import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haversineKm, bucketForKm } from '../src/modules/listings/listing.distance.js';
test('Haversine y rangos con límites exactos, misma zona y antípodas', () => {
  assert.equal(haversineKm([0, 0], [0, 0]), 0);
  assert.ok(Math.abs(haversineKm([0, 0], [0, 1]) - 111.1949) < 0.001);
  assert.equal(bucketForKm(0.9999), '<1km');
  assert.equal(bucketForKm(1), '1-3km');
  assert.equal(bucketForKm(3), '1-3km');
  assert.equal(bucketForKm(3.00001), '3-6km');
  assert.equal(bucketForKm(6), '3-6km');
  assert.equal(bucketForKm(6.00001), '>6km');
  assert.equal(bucketForKm(100, true), '<1km');
  assert.ok(Number.isFinite(haversineKm([0, 0], [180, 0])));
});

