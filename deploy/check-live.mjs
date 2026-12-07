import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';

// Solo lectura: no registra cuentas, envía correos ni cambia datos.
let failures = 0;
let checks = 0;
try {
  const { values } = parseArgs({ options: { origin: { type: 'string' } } });
  const origin = new URL(values.origin ?? 'https://marketnear.onrender.com');
  assert.equal(origin.protocol, 'https:');
  assert.equal(origin.origin, values.origin ?? 'https://marketnear.onrender.com');
  assert.ok(!origin.username && !origin.password);
  const get = (path, headers = {}) => fetch(new URL(path, origin), {
    headers, redirect: 'error', signal: AbortSignal.timeout(15_000),
  });
  async function check(name, run) {
    checks++;
    try { await run(); console.log('OK ' + name); }
    catch { failures++; console.error('FALLO ' + name); }
  }
  for (const [path, status] of [['/health', 'ok'], ['/ready', 'ready']]) {
    await check(path, async () => {
      const response = await get(path);
      assert.equal(response.status, 200);
      assert.equal((await response.json()).status, status);
    });
  }
  await check('catálogo público sin coordenadas', async () => {
    const response = await get('/api/zones');
    assert.equal(response.status, 200);
    const { zones } = await response.json();
    assert.ok(Array.isArray(zones) && zones.length > 0);
    for (const zone of zones) assert.deepEqual(Object.keys(zone).sort(), ['id', 'municipality', 'name']);
    assert.match(response.headers.get('cache-control') ?? '', /no-store/);
  });
  await check('perfil exige sesión', async () => {
    const response = await get('/api/me');
    assert.equal(response.status, 401);
    assert.equal((await response.json()).error.code, 'UNAUTHORIZED');
  });
  await check('CORS permite el origen público', async () => {
    const response = await get('/api/zones', { Origin: origin.origin });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-origin'), origin.origin);
  });
  await check('CORS rechaza un origen externo', async () => {
    const response = await get('/api/zones', { Origin: 'https://untrusted.invalid' });
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, 'ORIGIN_NOT_ALLOWED');
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  });
  for (const path of ['/.env', '/package.json', '/api/does-not-exist', '/uploads/invalid.webp']) {
    await check('recurso privado o inexistente: ' + path, async () => {
      const response = await get(path);
      assert.equal(response.status, 404);
      assert.equal((await response.json()).error.code, 'NOT_FOUND');
    });
  }
  await check('HTML, cabeceras y recursos compilados', async () => {
    const response = await get('/');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /text\/html/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(response.headers.get('content-security-policy'));
    assert.ok(response.headers.get('strict-transport-security'));
    assert.equal(response.headers.get('x-powered-by'), null);
    const html = await response.text();
    const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+\.(?:js|css))"/g)].map(match => match[1]);
    assert.ok(assets.some(path => path.endsWith('.js')) && assets.some(path => path.endsWith('.css')));
    for (const asset of assets) {
      const result = await get(asset);
      assert.equal(result.status, 200);
      assert.match(result.headers.get('content-type') ?? '', asset.endsWith('.css') ? /text\/css/ : /javascript/);
      assert.ok((await result.arrayBuffer()).byteLength > 0);
    }
  });
  console.log(`${checks - failures}/${checks} comprobaciones aprobadas. No se modificaron datos.`);
  process.exitCode = failures ? 1 : 0;
} catch {
  console.error('Configuración inválida. Usa --origin https://dominio sin rutas ni credenciales.');
  process.exitCode = 1;
}
