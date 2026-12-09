import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { verifyOtpResponseSchema, meResponseSchema } from '@marketnear/shared';
import { harness, type Harness } from './helpers.js';

let h: Harness;
before(async () => { h = await harness(); });
after(async () => { if (h) await h.close(); });

test('registro, segundo login e identidad con contrato compartido', async () => {
  const start = performance.now();
  const email = 'person@example.com';
  const issued = await request(h.app).post('/api/auth/register').send({ email: ' Person@Example.com ', password: 'Clave de pruebas 2026' }).expect(202);
  assert.equal(issued.headers['cache-control'], 'no-store');
  const code = h.codes.get(email)!;
  assert.equal(code.length, 6);
  assert.equal(JSON.stringify(issued.body).includes(code), false);
  const login = await request(h.app).post('/api/auth/verify-email').send({ email, code }).expect(200);
  const session = verifyOtpResponseSchema.parse(login.body);
  assert.equal(session.user.email, email);
  const me = await request(h.app).get('/api/me').set('Authorization', 'Bearer ' + session.accessToken).expect(200);
  assert.deepEqual(meResponseSchema.parse(me.body).user, session.user);
  await request(h.app).post('/api/auth/verify-email').send({ email, code }).expect(401);
  const second = await request(h.app).post('/api/auth/login').send({ email, password: 'Clave de pruebas 2026' }).expect(200);
  assert.equal(second.body.user.id, session.user.id);
  assert.equal(await h.models.User.countDocuments({ email }), 1);
  assert.ok(performance.now() - start < 120_000);
});

test('entradas estrictas, NoSQL, CORS, JSON y límites de cuerpo', async () => {
  const isolated = await harness();
  try {
    for (const body of [{ email: { $ne: null } }, { email: 'x@example.com', extra: 1 }, { email: 'invalido' }]) {
      await request(isolated.app).post('/api/auth/register').send({ password: 'Clave de pruebas 2026', ...body }).expect(400);
    }
    await request(isolated.app).post('/api/auth/verify-email').send({ email: 'x@example.com', code: 123456 }).expect(400);
    await request(isolated.app).post('/api/auth/register').set('Origin', 'https://evil.example').send({ email: 'x@example.com', password: 'Clave de pruebas 2026' }).expect(403);
    await request(isolated.app).post('/api/auth/register').set('Origin', 'http://localhost:5173').send({ email: 'x@example.com', password: 'Clave de pruebas 2026' }).expect(202);
    await request(isolated.app).post('/api/auth/register').set('Content-Type', 'application/json').send('{broken').expect(400);
    await request(isolated.app).post('/api/auth/register').send({ email: 'z'.repeat(103_000), password: 'Clave de pruebas 2026' }).expect(413);
    const missing = await request(isolated.app).get('/missing').expect(404);
    assert.equal(missing.body.error.code, 'NOT_FOUND');
    assert.ok(missing.headers['x-content-type-options']);
    const csp = String(missing.headers['content-security-policy']);
    assert.match(csp, /img-src 'self' data: blob:/);
    assert.match(csp, /script-src 'self'/);
  } finally { await isolated.close(); }
});

test('JWT rechaza ausencia, alteración, caducidad, algoritmo, iss/aud y usuario inexistente', async () => {
  await request(h.app).get('/api/me').expect(401);
  await request(h.app).get('/api/me').set('Authorization', 'Bearer invalid').expect(401);
  const user = await h.models.User.findOne().orFail();
  const base = { algorithm: 'HS256' as const, issuer: 'marketnear-api', audience: 'marketnear-clients', subject: user.id, expiresIn: 3600 };
  const secret = Buffer.from(h.config.JWT_SECRET, 'hex');
  await request(h.app).get('/api/me').set('Authorization', 'Bearer ' + jwt.sign({ sv: user.sessionVersion }, secret, base)).expect(200);
  const invalid = [
    jwt.sign({}, secret, { ...base, expiresIn: -1 }),
    jwt.sign({}, secret, { ...base, issuer: 'other' }),
    jwt.sign({}, secret, { ...base, audience: 'other' }),
    jwt.sign({}, secret, { ...base, algorithm: 'HS384' }),
    jwt.sign({}, 'different-secret', base),
    jwt.sign({}, secret, { ...base, subject: '000000000000000000000000' }),
    jwt.sign({}, secret, { ...base, subject: 'invalid-id' }),
    jwt.sign({}, secret, { algorithm: 'HS256', issuer: base.issuer, audience: base.audience, subject: user.id }),
  ];
  for (const token of invalid) {
    const response = await request(h.app).get('/api/me').set('Authorization', 'Bearer ' + token).expect(401);
    assert.deepEqual(response.body, { error: { code: 'UNAUTHORIZED', message: 'Autenticación requerida.' } });
  }
});

test('cooldown, cuota email y ventana; límites IP sin confiar en X-Forwarded-For', async () => {
  const isolated = await harness();
  try {
    const email = 'limit@example.com';
    await request(isolated.app).post('/api/auth/forgot-password').send({ email }).expect(202);
    const cooldown = await request(isolated.app).post('/api/auth/forgot-password').send({ email }).expect(429);
    assert.ok(Number(cooldown.headers['retry-after']) > 0);
    for (let i = 0; i < 4; i++) {
      isolated.advance(60_001);
      await request(isolated.app).post('/api/auth/forgot-password').send({ email }).expect(202);
    }
    isolated.advance(60_001);
    await request(isolated.app).post('/api/auth/forgot-password').send({ email }).expect(429);
    isolated.advance(3_600_001);
    await request(isolated.app).post('/api/auth/forgot-password').send({ email }).expect(202);
  } finally { await isolated.close(); }
  const ip = await harness();
  try {
    for (let i = 0; i < 10; i++) await request(ip.app).post('/api/auth/forgot-password').send({ email: 'ip' + i + '@example.com' }).expect(202);
    await request(ip.app).post('/api/auth/forgot-password').set('X-Forwarded-For', '8.8.8.8').send({ email: 'next@example.com' }).expect(429);
    ip.advance(900_001);
    await request(ip.app).post('/api/auth/forgot-password').send({ email: 'next@example.com' }).expect(202);
  } finally { await ip.close(); }
});

test('límite HTTP verify por email y por IP', async () => {
  const isolated = await harness();
  try {
    for (let i = 0; i < 20; i++) await request(isolated.app).post('/api/auth/verify-email').send({ email: 'none@example.com', code: '000000' }).expect(401);
    await request(isolated.app).post('/api/auth/verify-email').send({ email: 'none@example.com', code: '000000' }).expect(429);
    for (let i = 0; i < 9; i++) await request(isolated.app).post('/api/auth/verify-email').send({ email: 'none' + i + '@example.com', code: '000000' }).expect(401);
    await request(isolated.app).post('/api/auth/verify-email').send({ email: 'last@example.com', code: '000000' }).expect(429);
  } finally { await isolated.close(); }
});

