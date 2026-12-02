import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { harness, type Harness } from './helpers.js';
import { hashPassword, verifyPassword } from '../src/modules/auth/password.js';

const password = 'Mi contraseña de prueba 2026';
const replacement = 'Una contraseña distinta 2026';
async function account(h: Harness, email: string) {
  await h.auth.register({ email, password });
  return h.auth.verifyEmail({ email, code: h.codes.get(email)! });
}
test('hash con sal única, verificación exacta y sin normalizar espacios', async () => {
  const first = await hashPassword(password), second = await hashPassword(password);
  assert.notEqual(first, second);
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword(password + ' ', first), false);
  assert.equal(await verifyPassword(password, null), false);
  assert.equal(first.includes(password), false);
});
test('registro no inicia sesión ni reserva cuenta hasta confirmar; no filtra secretos', async () => {
  const h = await harness();
  try {
    const email = 'pending@example.com';
    const issued = await request(h.app).post('/api/auth/register').send({ email, password }).expect(202);
    assert.equal(await h.models.User.countDocuments({ email }), 0);
    await request(h.app).post('/api/auth/login').send({ email, password }).expect(401);
    assert.equal(JSON.stringify(issued.body).includes(password), false);
    const session = await h.auth.verifyEmail({ email, code: h.codes.get(email)! });
    const dbUser = await h.models.User.findOne({ email }).lean();
    assert.equal(dbUser?.passwordHash, undefined);
    const me = await request(h.app).get('/api/me').set('Authorization', 'Bearer ' + session.accessToken).expect(200);
    assert.equal('passwordHash' in me.body.user, false);
    assert.equal('sessionVersion' in me.body.user, false);
    for (const route of ['request-otp', 'verify-otp']) {
      await request(h.app).post('/api/auth/' + route).send({ email, code: '000001' }).expect(404);
    }
  } finally { await h.close(); }
});
test('recuperación cambia contraseña, revoca todas las sesiones y rechaza reutilización', async () => {
  const h = await harness();
  try {
    const email = 'reset@example.com';
    const original = await account(h, email);
    const another = await h.auth.login({ email, password });
    await request(h.app).post('/api/auth/forgot-password').send({ email }).expect(202);
    const code = h.codes.get(email)!;
    await request(h.app).post('/api/auth/reset-password').send({ email, code, password: replacement }).expect(200);
    for (const token of [original.accessToken, another.accessToken]) {
      await request(h.app).get('/api/me').set('Authorization', 'Bearer ' + token).expect(401);
    }
    await request(h.app).post('/api/auth/login').send({ email, password }).expect(401);
    const current = await h.auth.login({ email, password: replacement });
    assert.equal(current.user.id, original.user.id);
    await request(h.app).get('/api/me').set('Authorization', 'Bearer ' + current.accessToken).expect(200);
    await request(h.app).post('/api/auth/reset-password').send({ email, code, password }).expect(401);
  } finally { await h.close(); }
});
test('cuenta anterior crea contraseña y conserva ID, perfil y relaciones', async () => {
  const h = await harness();
  try {
    const email = 'legacy@example.com';
    const user = await h.models.User.create({ email, emailVerified: true, name: 'Cuenta anterior' });
    await h.models.User.collection.updateOne({ _id: user._id }, { $unset: { passwordHash: '', sessionVersion: '' } });
    const token = jwt.sign({}, Buffer.from(h.config.JWT_SECRET, 'hex'), {
      algorithm: 'HS256', subject: user.id, expiresIn: 604800, issuer: 'marketnear-api', audience: 'marketnear-clients',
    });
    await request(h.app).get('/api/me').set('Authorization', 'Bearer ' + token).expect(200);
    await h.auth.forgotPassword({ email });
    await h.auth.resetPassword({ email, code: h.codes.get(email)!, password });
    await request(h.app).get('/api/me').set('Authorization', 'Bearer ' + token).expect(401);
    const session = await h.auth.login({ email, password });
    assert.equal(session.user.id, user.id); assert.equal(session.user.name, 'Cuenta anterior');
    assert.equal(await h.models.User.countDocuments({ email }), 1);
  } finally { await h.close(); }
});
test('registro repetido no cambia contraseña ni invalida una recuperación pendiente', async () => {
  const h = await harness();
  try {
    const email = 'existing@example.com';
    await account(h, email);
    await h.auth.forgotPassword({ email });
    const code = h.codes.get(email)!;
    await h.auth.register({ email, password: replacement });
    assert.equal(h.codes.get(email), code);
    await h.auth.login({ email, password });
    await assert.rejects(h.auth.login({ email, password: replacement }), { code: 'INVALID_CREDENTIALS' });
    await h.auth.resetPassword({ email, code, password: replacement });
  } finally { await h.close(); }
});
test('finalidades separadas, caducidad y cinco intentos también en recuperación', async () => {
  const h = await harness();
  try {
    const email = 'purpose@example.com';
    await h.auth.register({ email, password });
    await assert.rejects(h.auth.resetPassword({ email, code: h.codes.get(email)!, password: replacement }), { code: 'INVALID_OTP' });
    await h.auth.verifyEmail({ email, code: h.codes.get(email)! });
    await h.auth.forgotPassword({ email });
    await assert.rejects(h.auth.verifyEmail({ email, code: h.codes.get(email)! }), { code: 'INVALID_OTP' });
    const first = h.codes.get(email)!;
    await h.auth.forgotPassword({ email });
    await assert.rejects(h.auth.resetPassword({ email, code: first, password: replacement }), { code: 'INVALID_OTP' });
    h.advance(600_000);
    await assert.rejects(h.auth.resetPassword({ email, code: h.codes.get(email)!, password: replacement }), { code: 'INVALID_OTP' });
    await h.auth.forgotPassword({ email });
    for (let i = 0; i < 5; i++) await assert.rejects(h.auth.resetPassword({ email, code: '999999', password: replacement }), { code: 'INVALID_OTP' });
    await assert.rejects(h.auth.resetPassword({ email, code: h.codes.get(email)!, password: replacement }), { code: 'INVALID_OTP' });
  } finally { await h.close(); }
});
test('dos restablecimientos simultáneos consumen el código solo una vez', async () => {
  const h = await harness();
  try {
    const email = 'reset-race@example.com';
    await account(h, email); await h.auth.forgotPassword({ email });
    const code = h.codes.get(email)!;
    const results = await Promise.allSettled([replacement, 'Otra contraseña para competir'].map(value => h.auth.resetPassword({ email, code, password: value })));
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(results.filter(result => result.status === 'rejected').length, 1);
  } finally { await h.close(); }
});
test('código asociado a credencial anterior no puede sobrescribir una recuperación posterior', async () => {
  const h = await harness();
  let resume = () => {}, reached = () => {};
  const ready = new Promise<void>(r => { reached = r; });
  const pause = new Promise<void>(r => { resume = r; });
  const original = h.models.User.updateOne.bind(h.models.User);
  let intercept = true;
  const updateMock = mock.method(h.models.User, 'updateOne', (...args: Parameters<typeof original>) => {
    if (intercept) { intercept = false; reached(); return pause.then(() => original(...args)); }
    return original(...args);
  });
  try {
    const email = 'credential-race@example.com'; await account(h, email);
    await h.auth.forgotPassword({ email });
    const first = h.auth.resetPassword({ email, code: h.codes.get(email)!, password });
    const rejected = assert.rejects(first, { code: 'INVALID_OTP' });
    await ready;
    await h.auth.forgotPassword({ email });
    await h.auth.resetPassword({ email, code: h.codes.get(email)!, password: replacement });
    resume(); await rejected;
    await h.auth.login({ email, password: replacement });
  } finally { resume(); updateMock.mock.restore(); await h.close(); }
});
test('correos ausentes no se crean en recuperación; validación y límites de acceso', async () => {
  const h = await harness();
  try {
    const email = 'absent@example.com';
    const absent = await request(h.app).post('/api/auth/forgot-password').send({ email }).expect(202);
    assert.equal(h.codes.has(email), false);
    await account(h, 'present@example.com');
    const present = await request(h.app).post('/api/auth/forgot-password').send({ email: 'present@example.com' }).expect(202);
    assert.deepEqual(absent.body, present.body);
    for (const value of ['corta', 'x'.repeat(129)]) {
      await request(h.app).post('/api/auth/register').send({ email: 'bad@example.com', password: value }).expect(400);
    }
    const missing = await request(h.app).post('/api/auth/login').send({ email, password }).expect(401);
    const wrong = await request(h.app).post('/api/auth/login').send({ email: 'present@example.com', password: replacement }).expect(401);
    assert.deepEqual(missing.body, wrong.body);
    for (let i = 1; i < 10; i++) await request(h.app).post('/api/auth/login').send({ email, password }).expect(401);
    await request(h.app).post('/api/auth/login').send({ email, password }).expect(429);
    await request(h.app).post('/api/auth/login').send({ email: { $ne: null }, password }).expect(400);
  } finally { await h.close(); }
});
