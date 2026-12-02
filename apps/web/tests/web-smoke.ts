import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { harness } from '../../api/tests/helpers.js';
import { seedZones } from '../../api/src/modules/zones/zones.seed.js';
import { zonesResponseSchema, verifyOtpResponseSchema, meResponseSchema, listingFeedResponseSchema } from '@marketnear/shared';
const h = await harness();
const apiServer = h.app.listen(0, '127.0.0.1');
let web: Awaited<ReturnType<typeof createServer>> | undefined;
const started = performance.now();
try {
  await new Promise<void>(resolve => apiServer.once('listening', resolve));
  await seedZones(h.models);
  const address = apiServer.address(); assert.ok(address && typeof address !== 'string');
  const target = 'http://127.0.0.1:' + address.port;
  web = await createServer({
    configFile: fileURLToPath(new URL('../vite.config.ts', import.meta.url)),
    root: fileURLToPath(new URL('../', import.meta.url)), logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, strictPort: false, proxy: { '/api': { target }, '/uploads': { target } } },
  });
  await web.listen();
  const port = web.httpServer!.address(); assert.ok(port && typeof port !== 'string');
  const base = 'http://127.0.0.1:' + port.port;
  const html = await fetch(base);
  assert.equal(html.status, 200);
  assert.ok((await html.text()).includes('/src/main.tsx'));
  assert.equal((await fetch(base + '/src/main.tsx')).status, 200);
  assert.equal((await fetch(base + '/src/styles.css')).status, 200);
  const zones = zonesResponseSchema.parse(await (await fetch(base + '/api/zones')).json());
  const email = 'proxy-smoke@example.com';
  const post = (path: string, body: unknown) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  assert.equal((await post('/api/auth/register', { email, password: 'Clave de pruebas 2026' })).status, 202);
  const login = await post('/api/auth/verify-email', { email, code: h.codes.get(email) });
  assert.equal(login.status, 200);
  const session = verifyOtpResponseSchema.parse(await login.json());
  const passwordLogin = await post('/api/auth/login', { email, password: 'Clave de pruebas 2026' });
  assert.equal(passwordLogin.status, 200);
  assert.equal(verifyOtpResponseSchema.parse(await passwordLogin.json()).user.id, session.user.id);
  const headers = { Authorization: 'Bearer ' + session.accessToken, 'Content-Type': 'application/json' };
  const profile = await fetch(base + '/api/me', { method: 'PATCH', headers, body: JSON.stringify({ name: 'Prueba de proxy', zoneId: zones.zones[0]!.id }) });
  assert.equal(profile.status, 200); meResponseSchema.parse(await profile.json());
  const feed = await fetch(base + '/api/listings?limit=20', { headers });
  assert.equal(feed.status, 200);
  assert.deepEqual(listingFeedResponseSchema.parse(await feed.json()).items, []);
  console.log('Web smoke OK: HTML, módulos, CSS y proxy real OTP/perfil/feed. ' + Math.round(performance.now() - started) + ' ms. No es una revisión visual de navegador.');
} finally {
  await web?.close();
  await new Promise<void>(resolve => apiServer.close(() => resolve()));
  await h.close();
}
