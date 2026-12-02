import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { harness } from './helpers.js';

test('diez verificaciones HTTP simultáneas producen exactamente una sesión', async () => {
  const h = await harness();
  try {
    const email = 'race@example.com';
    await request(h.app).post('/api/auth/register').send({ email, password: 'Clave de pruebas 2026' }).expect(202);
    const code = h.codes.get(email);
    const responses = await Promise.all(Array.from({ length: 10 }, () =>
      request(h.app).post('/api/auth/verify-email').send({ email, code })));
    assert.equal(responses.filter(x => x.status === 200).length, 1);
    assert.equal(responses.filter(x => x.status === 401).length, 9);
    assert.equal(await h.models.User.countDocuments({ email }), 1);
  } finally { await h.close(); }
});

test('reenvío invalida código anterior y diez fallos no superan cinco', async () => {
  const h = await harness();
  try {
    const email = 'retry@example.com';
    await h.auth.register({ email, password: 'Clave de pruebas 2026' });
    const first = h.codes.get(email)!;
    await h.auth.register({ email, password: 'Clave de pruebas 2026' });
    await assert.rejects(h.auth.verifyEmail({ email, code: first }), { code: 'INVALID_OTP' });
    await Promise.allSettled(Array.from({ length: 10 }, () => h.auth.verifyEmail({ email, code: '999999' })));
    const otp = await h.models.Otp.findOne({ email }).orFail();
    assert.equal(otp.attempts, 5);
    await assert.rejects(h.auth.verifyEmail({ email, code: h.codes.get(email)! }), { code: 'INVALID_OTP' });
  } finally { await h.close(); }
});

test('diez emisiones concurrentes conservan un OTP y primeros accesos una sola cuenta', async () => {
  const h = await harness();
  try {
    const email = 'new@example.com';
    await Promise.all(Array.from({ length: 10 }, () => h.auth.register({ email, password: 'Clave de pruebas 2026' })));
    assert.equal(await h.models.Otp.countDocuments({ email }), 1);
    await h.auth.verifyEmail({ email, code: h.codes.get(email)! });
    const sessions = await Promise.all(Array.from({ length: 10 }, () => h.auth.login({ email, password: 'Clave de pruebas 2026' })));
    assert.equal(new Set(sessions.map(session => session.user.id)).size, 1);
    assert.equal(await h.models.User.countDocuments({ email }), 1);
  } finally { await h.close(); }
});

test('fallo SMTP anterior no borra un reenvío posterior', async () => {
  let rejectFirst: (error: Error) => void = () => {};
  let announceFirst: () => void = () => {};
  const entered = new Promise<void>(resolve => { announceFirst = resolve; });
  let call = 0;
  let latest = '';
  const h = await harness({ sender: { async sendOtp(_email, code) {
    if (++call === 1) {
      announceFirst();
      return new Promise<void>((_resolve, reject) => { rejectFirst = reject; });
    }
    latest = code;
  } } });
  try {
    const email = 'smtp@example.com';
    const first = h.auth.register({ email, password: 'Clave de pruebas 2026' });
    const failure = assert.rejects(first, { code: 'SERVICE_UNAVAILABLE' });
    await entered;
    await h.auth.register({ email, password: 'Clave de pruebas 2026' });
    rejectFirst(new Error('smtp credentials internal'));
    await failure;
    await h.auth.verifyEmail({ email, code: latest });
  } finally { await h.close(); }
});

test('SMTP fallido responde 503 sin detalles ni código activo', async () => {
  const h = await harness({ sender: { async sendOtp() { throw new Error('password=secret'); } } });
  try {
    const response = await request(h.app).post('/api/auth/register').send({ email: 'down@example.com', password: 'Clave de pruebas 2026' }).expect(503);
    assert.deepEqual(response.body, { error: { code: 'SERVICE_UNAVAILABLE', message: 'Servicio temporalmente no disponible.' } });
    assert.equal(await h.models.Otp.countDocuments(), 0);
  } finally { await h.close(); }
});

test('reenvío durante una verificación impide consumir la generación anterior', async () => {
  const h = await harness();
  let readReady: () => void = () => {};
  let resume: () => void = () => {};
  const ready = new Promise<void>(resolve => { readReady = resolve; });
  const paused = new Promise<void>(resolve => { resume = resolve; });
  const collection = h.models.Otp.collection;
  const original = collection.findOne.bind(collection);
  let intercept = true;
  const readMock = mock.method(collection, 'findOne', async (...args: Parameters<typeof original>) => {
    const result = await original(...args);
    if (intercept && result) {
      intercept = false;
      readReady();
      await paused;
    }
    return result;
  });
  try {
    const email = 'replace-race@example.com';
    await h.auth.register({ email, password: 'Clave de pruebas 2026' });
    const verifying = h.auth.verifyEmail({ email, code: h.codes.get(email)! });
    const rejected = assert.rejects(verifying, { code: 'INVALID_OTP' });
    await ready;
    await h.auth.register({ email, password: 'Clave de pruebas 2026' });
    resume();
    await rejected;
    await h.auth.verifyEmail({ email, code: h.codes.get(email)! });
  } finally {
    resume();
    readMock.mock.restore();
    await h.close();
  }
});

