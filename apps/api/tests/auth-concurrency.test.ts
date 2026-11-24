import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { harness } from './helpers.js';
import { findOrCreateVerifiedUser } from '../src/modules/users/user.service.js';

test('diez verificaciones HTTP simultáneas producen exactamente una sesión', async () => {
  const h = await harness();
  try {
    const email = 'race@example.com';
    await request(h.app).post('/api/auth/request-otp').send({ email }).expect(202);
    const code = h.codes.get(email);
    const responses = await Promise.all(Array.from({ length: 10 }, () =>
      request(h.app).post('/api/auth/verify-otp').send({ email, code })));
    assert.equal(responses.filter(x => x.status === 200).length, 1);
    assert.equal(responses.filter(x => x.status === 401).length, 9);
    assert.equal(await h.models.User.countDocuments({ email }), 1);
  } finally { await h.close(); }
});

test('reenvío invalida código anterior y diez fallos no superan cinco', async () => {
  const h = await harness();
  try {
    const email = 'retry@example.com';
    await h.auth.requestOtp({ email });
    const first = h.codes.get(email)!;
    await h.auth.requestOtp({ email });
    await assert.rejects(h.auth.verifyOtp({ email, code: first }), { code: 'INVALID_OTP' });
    await Promise.allSettled(Array.from({ length: 10 }, () => h.auth.verifyOtp({ email, code: '999999' })));
    const otp = await h.models.Otp.findOne({ email }).orFail();
    assert.equal(otp.attempts, 5);
    await assert.rejects(h.auth.verifyOtp({ email, code: h.codes.get(email)! }), { code: 'INVALID_OTP' });
  } finally { await h.close(); }
});

test('diez emisiones concurrentes conservan un OTP y primeros accesos una sola cuenta', async () => {
  const h = await harness();
  try {
    const email = 'new@example.com';
    await Promise.all(Array.from({ length: 10 }, () => h.auth.requestOtp({ email })));
    assert.equal(await h.models.Otp.countDocuments({ email }), 1);
    const users = await Promise.all(Array.from({ length: 10 }, () =>
      findOrCreateVerifiedUser(h.models, email, Date.now())));
    assert.equal(new Set(users.map(user => user.id)).size, 1);
    // Cada acceso usa el único desafío vigente, sin borrar el usuario entre accesos.
    for (let i = 0; i < 10; i++) {
      await h.auth.requestOtp({ email });
      await h.auth.verifyOtp({ email, code: h.codes.get(email)! });
    }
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
    const first = h.auth.requestOtp({ email });
    const failure = assert.rejects(first, { code: 'SERVICE_UNAVAILABLE' });
    await entered;
    await h.auth.requestOtp({ email });
    rejectFirst(new Error('smtp credentials internal'));
    await failure;
    await h.auth.verifyOtp({ email, code: latest });
  } finally { await h.close(); }
});

test('SMTP fallido responde 503 sin detalles ni código activo', async () => {
  const h = await harness({ sender: { async sendOtp() { throw new Error('password=secret'); } } });
  try {
    const response = await request(h.app).post('/api/auth/request-otp').send({ email: 'down@example.com' }).expect(503);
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
    await h.auth.requestOtp({ email });
    const verifying = h.auth.verifyOtp({ email, code: h.codes.get(email)! });
    const rejected = assert.rejects(verifying, { code: 'INVALID_OTP' });
    await ready;
    await h.auth.requestOtp({ email });
    resume();
    await rejected;
    await h.auth.verifyOtp({ email, code: h.codes.get(email)! });
  } finally {
    resume();
    readMock.mock.restore();
    await h.close();
  }
});

