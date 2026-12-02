import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { meResponseSchema, type PublicMessage } from '@marketnear/shared';
import { Api, ApiError } from '../src/api';
import { mergeMessages } from '../src/messages';
import { readStoredSession } from '../src/session';
import { emptyFilters, feedPath } from '../src/catalog-query';

const { androidConfig } = require('../build-config.cjs');

test('sesión dañada, vacía o de otro servidor vuelve al acceso', () => {
  for (const raw of [null, '{broken', '{}', 'null', '123', JSON.stringify({ origin: 'https://old.example', token: 'abc' }), JSON.stringify({ origin: 'https://new.example', token: '' })]) {
    assert.equal(readStoredSession(raw, 'https://new.example'), null);
  }
  assert.equal(readStoredSession(JSON.stringify({ origin: 'https://new.example', token: 'abc' }), 'https://new.example'), 'abc');
});
test('filtros y búsqueda se codifican y el estado solo se pide para publicaciones propias', () => {
  const filters = { ...emptyFilters, category: 'hogar', distance: '1-3km', status: 'cerrada' };
  const own = new URL('https://example.com' + feedPath('Mesa & silla', true, filters)).searchParams;
  assert.equal(own.get('q'), 'Mesa & silla'); assert.equal(own.get('mine'), 'true'); assert.equal(own.get('status'), 'cerrada');
  assert.equal(own.get('category'), 'hogar'); assert.equal(own.get('distance'), '1-3km');
  const publicFeed = new URL('https://example.com' + feedPath('', false, filters)).searchParams;
  assert.equal(publicFeed.has('status'), false); assert.equal(publicFeed.has('mine'), false); assert.equal(publicFeed.has('q'), false);
});
test('HTTP se limita a variantes internas y destinos privados', () => {
  assert.throws(() => androidConfig({ EXPO_PUBLIC_API_URL: 'http://127.0.0.1:3000' }), /HTTPS/);
  assert.throws(() => androidConfig({ MARKETNEAR_ANDROID_TEST: '1', EXPO_PUBLIC_API_URL: 'http://example.com' }), /HTTPS/);
  assert.throws(() => androidConfig({ EXPO_PUBLIC_API_URL: 'https://user:pass@example.com' }), /credenciales/);
  assert.equal(androidConfig({ MARKETNEAR_ANDROID_TEST: '1' }).extra.apiOrigin, 'http://127.0.0.1:3000');
  assert.notEqual(androidConfig({ EXPO_PUBLIC_API_URL: 'https://example.com' }).android.package,
    androidConfig({ MARKETNEAR_ANDROID_TEST: '1' }).android.package);
});

test('solo un 401 del token vigente invalida la sesión', async () => {
  let token = 'a';
  const expired: string[] = [];
  const api = new Api('https://example.com', () => token, value => expired.push(value), async (_url, init) => {
    const used = new Headers(init?.headers).get('Authorization');
    if (used === 'Bearer a') token = 'b';
    return new Response('{}', { status: 401 });
  });
  await assert.rejects(api.request('/me', meResponseSchema), ApiError);
  assert.deepEqual(expired, []);
  await assert.rejects(api.request('/me', meResponseSchema), ApiError);
  assert.deepEqual(expired, ['b']);
});

test('no reintenta escrituras, conserva Retry-After y rechaza respuesta incompatible', async () => {
  let calls = 0;
  const api = new Api('https://example.com', () => null, () => {}, async () => {
    calls++;
    return calls === 1 ? new Response('{}', { status: 429, headers: { 'Retry-After': '21' } }) : new Response('{}');
  });
  await assert.rejects(api.request('/me', meResponseSchema, { method: 'PATCH', json: {} }), (e: unknown) => e instanceof ApiError && e.status === 429 && e.retryAfter === 21);
  assert.equal(calls, 1);
  await assert.rejects(api.request('/me', meResponseSchema), /incompatibles/);
});

test('fusión no duplica mensajes, respeta borrados y reinicio', () => {
  const msg: PublicMessage = {
    id: '1', interactionId: '2', senderId: '3', text: 'Hola', createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z', deletedAt: null,
  };
  const removed = { ...msg, text: null, updatedAt: '2026-11-01T00:00:01.000Z', deletedAt: '2026-11-01T00:00:01.000Z' };
  assert.deepEqual(mergeMessages([msg], [msg, removed, msg]), [removed]);
  assert.deepEqual(mergeMessages([removed], [], true), []);
  assert.equal(mergeMessages([], Array.from({ length: 350 }, (_, i) => ({ ...msg, id: String(i) }))).length, 300);
});
