import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedZones } from '../src/modules/zones/zones.seed.js';
import { harness } from './helpers.js';

test('seed tres veces conserva cuatro zonas, IDs y correcciones manuales', async () => {
  const h = await harness();
  try {
    await seedZones(h.models);
    const before = await h.models.Zone.find().sort({ name: 1 }).select('+center').lean();
    assert.equal(before.length, 4);
    assert.deepEqual(before.map(zone => zone.name), ['Huauchinango Centro', 'Necaxa', 'Tenango de las Flores', 'Xicotepec Centro']);
    const zoneId = before[0]!._id;
    await h.models.Zone.updateOne({ _id: zoneId }, { $set: { center: { type: 'Point', coordinates: [-98.051, 20.174] } } });
    await seedZones(h.models);
    await seedZones(h.models);
    const after = await h.models.Zone.find().sort({ name: 1 }).select('+center').lean();
    assert.equal(after.length, 4);
    assert.deepEqual(before.map(zone => zone._id.toString()), after.map(zone => zone._id.toString()));
    assert.deepEqual(after[0]!.center.coordinates, [-98.051, 20.174]);
    const indexes = await h.models.Zone.collection.indexes();
    assert.ok(indexes.some(index => index.key.center === '2dsphere'));
    assert.ok(indexes.some(index => index.unique && index.key.municipality === 1 && index.key.name === 1));
  } finally { await h.close(); }
});

test('seed simultáneo no duplica; proyección por defecto oculta center', async () => {
  const h = await harness();
  try {
    await Promise.all(Array.from({ length: 5 }, () => seedZones(h.models)));
    assert.equal(await h.models.Zone.countDocuments(), 4);
    const zones = await h.models.Zone.find().lean();
    assert.ok(zones.every(zone => !Object.hasOwn(zone, 'center')));
    assert.ok((await h.models.Zone.findOne().select('+center').orFail()).center.coordinates.length === 2);
  } finally { await h.close(); }
});

test('modelo rechaza centros ausentes, tipo inválido y coordenadas fuera de rango', async () => {
  const h = await harness();
  try {
    const base = { name: 'Zona inválida', municipality: 'Prueba' };
    for (const center of [
      undefined, { type: 'LineString', coordinates: [0, 0] },
      { type: 'Point', coordinates: [0] }, { type: 'Point', coordinates: [0, 0, 0] },
      { type: 'Point', coordinates: [181, 0] }, { type: 'Point', coordinates: [0, 91] },
      { type: 'Point', coordinates: [Number.NaN, 0] },
    ]) {
      const zone = new h.models.Zone({ ...base, center });
      await assert.rejects(zone.validate());
    }
    assert.equal(await h.models.Zone.countDocuments(), 0);
  } finally { await h.close(); }
});
