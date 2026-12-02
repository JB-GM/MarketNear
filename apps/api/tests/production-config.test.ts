import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { parseEnv } from '../src/config/env.js';
import { requestContext } from '../src/middleware/request-context.js';
import { harness } from './helpers.js';

const production = {
  NODE_ENV: 'production', OTP_SECRET: 'ab'.repeat(32), JWT_SECRET: 'cd'.repeat(32),
  SMTP_USER: 'qa@example.com', SMTP_PASS: 'test-only',
  MONGODB_URI: 'mongodb://app:fake@127.0.0.1/marketnear_prod',
  PUBLIC_ORIGIN: 'https://marketnear.example', UPLOAD_ROOT: '/var/lib/marketnear/uploads',
};
test('producción exige origen HTTPS y almacenamiento absoluto; desarrollo sigue en loopback', () => {
  const config = parseEnv({ ...production, HOST: '0.0.0.0' });
  assert.deepEqual(config.CORS_ORIGINS, ['https://marketnear.example']);
  assert.equal(config.HOST, '0.0.0.0'); assert.equal(config.TRUST_PROXY, false);
  for (const PUBLIC_ORIGIN of [undefined, 'http://marketnear.example', 'https://localhost', 'https://user:pass@marketnear.example', 'https://marketnear.example/path']) {
    assert.throws(() => parseEnv({ ...production, PUBLIC_ORIGIN }));
  }
  for (const UPLOAD_ROOT of [undefined, 'uploads']) assert.throws(() => parseEnv({ ...production, UPLOAD_ROOT }));
  assert.throws(() => parseEnv({ ...production, NODE_ENV: 'development', HOST: '0.0.0.0' }));
  for (const CORS_ORIGINS of ['*', 'http://localhost:5173', 'https://marketnear.example,', 'https://marketnear.example/?x=1']) {
    assert.throws(() => parseEnv({ ...production, CORS_ORIGINS }));
  }
  for (const TRUST_PROXY of ['true', '1', '*', '127.0.0.1/99', '0.0.0.0/0', '::/0', 'loopback,']) assert.throws(() => parseEnv({ ...production, TRUST_PROXY }));
  assert.deepEqual(parseEnv({ ...production, TRUST_PROXY: '127.0.0.1,172.30.0.10/32' }).TRUST_PROXY, ['127.0.0.1', '172.30.0.10/32']);
});
test('CORS público permite solo el origen elegido y clientes nativos sin Origin', async () => {
  const h = await harness({ env: production });
  try {
    const allowed = await request(h.app).get('/api/zones').set('Origin', production.PUBLIC_ORIGIN).expect(200);
    assert.equal(allowed.headers['access-control-allow-origin'], production.PUBLIC_ORIGIN);
    await request(h.app).get('/api/zones').expect(200);
    for (const origin of ['https://evil.example', 'http://localhost:5173', 'null']) {
      await request(h.app).get('/api/zones').set('Origin', origin).expect(403);
    }
    await request(h.app).options('/api/auth/login').set('Origin', production.PUBLIC_ORIGIN)
      .set('Access-Control-Request-Method', 'POST').expect(204);
  } finally { await h.close(); }
});
test('proxy confiable separa cuotas por cliente; cabeceras de un origen no confiable no las evaden', async () => {
  const trusted = await harness({ env: { TRUST_PROXY: 'loopback' } });
  try {
    for (let i = 0; i < 10; i++) {
      await request(trusted.app).post('/api/auth/forgot-password').set('X-Forwarded-For', '198.51.100.1')
        .send({ email: 'a' + i + '@example.com' }).expect(202);
    }
    await request(trusted.app).post('/api/auth/forgot-password').set('X-Forwarded-For', '198.51.100.1')
      .send({ email: 'blocked@example.com' }).expect(429);
    await request(trusted.app).post('/api/auth/forgot-password').set('X-Forwarded-For', '198.51.100.2')
      .send({ email: 'other@example.com' }).expect(202);
  } finally { await trusted.close(); }
  const untrusted = await harness({ env: { TRUST_PROXY: '192.0.2.1' } });
  try {
    for (let i = 0; i < 10; i++) {
      await request(untrusted.app).post('/api/auth/forgot-password').set('X-Forwarded-For', '198.51.100.' + i)
        .send({ email: 'a' + i + '@example.com' }).expect(202);
    }
    await request(untrusted.app).post('/api/auth/forgot-password').set('X-Forwarded-For', '203.0.113.1')
      .send({ email: 'blocked@example.com' }).expect(429);
  } finally { await untrusted.close(); }
});
test('cada petición recibe ID propio y los registros excluyen secretos incluso en errores', async () => {
  const lines: string[] = [];
  const app = express();
  app.use(requestContext(true, line => lines.push(line)));
  app.use(express.json());
  app.post('/auth/login', (_req, res) => res.status(401).json({ error: 'Credenciales inválidas.' }));
  const first = await request(app).post('/auth/login?email=private@example.com').set('X-Request-ID', 'forged-id')
    .set('Authorization', 'Bearer private-token').send({ password: 'private-password' }).expect(401);
  const second = await request(app).post('/auth/login').send({}).expect(401);
  assert.match(String(first.headers['x-request-id']), /^[a-f0-9-]{36}$/);
  assert.notEqual(first.headers['x-request-id'], second.headers['x-request-id']);
  assert.equal(lines.length, 2);
  for (const line of lines) {
    const entry = JSON.parse(line);
    assert.equal(entry.route, '/auth/login'); assert.equal(entry.status, 401);
    for (const secret of ['private@example.com', 'private-token', 'private-password', 'forged-id']) assert.equal(line.includes(secret), false);
  }
});
