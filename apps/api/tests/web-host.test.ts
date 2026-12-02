import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { webHost } from '../src/web-host.js';
import { parseEnv } from '../src/config/env.js';

test('web de producción sirve HTML y assets sin ocultar errores de API, fotos ni archivos privados', async () => {
  const root = await mkdtemp(join(tmpdir(), 'marketnear-web-host-'));
  try {
    await mkdir(join(root, 'assets'));
    await writeFile(join(root, 'index.html'), '<!doctype html><title>MarketNear</title>');
    await writeFile(join(root, 'assets/index-abc123.js'), 'console.log("public")');
    await writeFile(join(root, '.env'), 'PRIVATE');
    const app = express(); app.use(webHost(root)); app.use((_req, res) => res.status(404).json({ error: 'missing' }));
    const html = await request(app).get('/').expect(200).expect('Content-Type', /html/);
    assert.equal(html.headers['cache-control'], 'no-cache');
    await request(app).get('/assets/index-abc123.js').expect(200).expect('Cache-Control', 'public, max-age=31536000, immutable');
    for (const url of ['/api/missing', '/api', '/uploads/missing.webp', '/ready', '/health', '/assets/missing.js', '/.env', '/not-found']) {
      await request(app).get(url).expect(404).expect('Content-Type', /json/);
    }
    await request(app).post('/').expect(404);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('modo de proxy Render exige su entorno y toma el cliente más cercano, no un prefijo falsificado', async () => {
  const base = { NODE_ENV: 'production', HOST: '0.0.0.0', RENDER: 'true', TRUST_PROXY: 'render', OTP_SECRET: 'ab'.repeat(32), JWT_SECRET: 'cd'.repeat(32), SMTP_USER: 'qa@example.com', SMTP_PASS: 'test-only', MONGODB_URI: 'mongodb://app:fake@127.0.0.1/marketnear_prod', PUBLIC_ORIGIN: 'https://marketnear.onrender.com', UPLOAD_ROOT: '/var/data/marketnear/uploads' };
  const config = parseEnv(base);
  assert.equal(config.TRUST_PROXY, 1);
  for (const override of [{ RENDER: 'false' }, { RENDER: undefined }, { NODE_ENV: 'test' }, { HOST: '127.0.0.1' }]) assert.throws(() => parseEnv({ ...base, ...override }));
  const app = express(); app.set('trust proxy', config.TRUST_PROXY); app.get('/', (req, res) => res.json({ ip: req.ip }));
  const response = await request(app).get('/').set('X-Forwarded-For', '203.0.113.99, 198.51.100.7').expect(200);
  assert.equal(response.body.ip, '198.51.100.7');
});
