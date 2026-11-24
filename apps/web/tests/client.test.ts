import { test } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { SessionStore, SESSION_KEY } from '../src/lib/session.js';
import { ApiClient, ApiError } from '../src/lib/api.js';
import { ChatSync } from '../src/lib/chat-sync.js';
import { parseRoute } from '../src/lib/routes.js';
import type { PublicMessage } from '@marketnear/shared';

function storage() {
  const map = new Map<string, string>([['other', 'keep']]);
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); }, removeItem: (k: string) => { map.delete(k); } };
}
test('sesión sobrevive recarga y limpia solo su clave; storage bloqueado permite memoria', () => {
  const disk = storage();
  const session = new SessionStore(disk);
  session.set('token-a');
  assert.equal(new SessionStore(disk).token, 'token-a');
  session.clear();
  assert.equal(disk.getItem(SESSION_KEY), null);
  assert.equal(disk.getItem('other'), 'keep');
  const blocked = new SessionStore({ getItem() { throw Error(); }, setItem() { throw Error(); }, removeItem() { throw Error(); } });
  blocked.set('memory'); assert.equal(blocked.token, 'memory'); blocked.clear(); assert.equal(blocked.token, null);
});
test('401 tardío no expulsa nueva sesión;403 mantiene sesión y errores429 incluyen espera', async () => {
  const session = new SessionStore(storage()); session.set('old');
  let release!: (r: Response) => void;
  const api = new ApiClient(session, () => new Promise(resolve => { release = resolve; }));
  const pending = api.request('/me', z.object({})).catch(e => e);
  session.set('new');
  release(new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'Sesión vencida.' } }), { status: 401 }));
  assert.ok(await pending instanceof ApiError); assert.equal(session.token, 'new');
  for (const status of [403, 429, 401]) {
    const client = new ApiClient(session, async () => new Response(JSON.stringify({ error: { code: 'DENIED', message: 'No disponible.' } }),
      { status, headers: { 'Retry-After': '8' } }));
    await assert.rejects(client.request('/me', z.object({})), (error: unknown) => error instanceof ApiError && error.retryAfter === 8);
    assert.equal(session.token, status === 401 ? null : 'new');
  }
});
test('cliente valida contrato y FormData no fuerza Content-Type; nunca reintenta escritura', async () => {
  const session = new SessionStore(storage()); session.set('a');
  let calls = 0;
  const client = new ApiClient(session, async (_url, options) => {
    calls++; const headers = new Headers(options?.headers);
    assert.equal(headers.get('Authorization'), 'Bearer a');
    assert.equal(headers.has('Content-Type'), false);
    return new Response('{}', { status: 200 });
  });
  await assert.rejects(client.request('/listings/id/images', z.object({ ok: z.literal(true) }), { method: 'POST', body: new FormData() }));
  assert.equal(calls, 1);
  await assert.rejects(client.request('https://example.com', z.object({})));
});
const id = 'a'.repeat(24), other = 'b'.repeat(24), epoch = '11111111-1111-4111-8111-111111111111';
const message = (n: number, deleted = false): PublicMessage => ({
  id: n.toString(16).padStart(24, '0'), interactionId: id, senderId: other,
  text: deleted ? null : 'texto' + n, deletedAt: deleted ? '2026-10-20T12:00:10.000Z' : null,
  createdAt: '2026-10-20T12:00:00.000Z', updatedAt: '2026-10-20T12:00:' + String(n).padStart(2, '0') + '.000Z',
});
test('polling drena páginas sin pérdidas, conserva cursor y aplica borrado/reset', async () => {
  const urls: string[] = [];
  const updates: PublicMessage[][] = [];
  const first = Array.from({ length: 10 }, (_, i) => ({
    messages: [message(i + 1)], nextAfter: message(i + 1).updatedAt, hasMore: i < 9, epoch, reset: false, pollIntervalMs: 4000 as const,
  }));
  const pages = [...first, { messages: [message(1, true)], nextAfter: '2026-10-20T12:00:11.000Z', hasMore: false, epoch, reset: false, pollIntervalMs: 4000 as const },
    { messages: [message(2)], nextAfter: message(2).updatedAt, hasMore: false, epoch: '22222222-2222-4222-8222-222222222222', reset: true, pollIntervalMs: 4000 as const }];
  const sync = new ChatSync(async path => { urls.push(path); return pages.shift()!; }, id, rows => updates.push(rows), () => {});
  await sync.poll(); assert.equal(updates.at(-1)!.length, 10);
  assert.ok(urls[1]!.includes(encodeURIComponent(message(1).updatedAt)));
  await sync.poll(); assert.equal(updates.at(-1)!.find(row => row.id === message(1).id)!.text, null);
  await sync.poll(); assert.deepEqual(updates.at(-1)!.map(row => row.id), [message(2).id]);
  sync.stop();
});
test('polling no superpone peticiones e ignora respuesta pendiente al salir', async () => {
  let resolve!: (v: unknown) => void; let calls = 0, updates = 0;
  const sync = new ChatSync(async () => { calls++; return await new Promise<unknown>(r => { resolve = r; }) as never; }, id, () => { updates++; }, () => {});
  const p = sync.poll(); await sync.poll(); assert.equal(calls, 1);
  sync.stop();
  resolve({ messages: [message(1)], nextAfter: message(1).updatedAt, hasMore: false, epoch, reset: false, pollIntervalMs: 4000 });
  await p; assert.equal(updates, 0);
});
test('rutas desconocidas e IDs inválidos no navegan a recursos arbitrarios', () => {
  assert.equal(parseRoute('#/publicaciones/' + id).name, 'listing');
  assert.equal(parseRoute('#/publicaciones/bad').name, 'missing');
  assert.equal(parseRoute('#/https://example.com').name, 'missing');
  assert.equal(parseRoute('#/constructor').name, 'missing');
  assert.equal(parseRoute('#/publicaciones/' + id + '//extra').name, 'missing');
});
