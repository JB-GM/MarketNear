import { test } from 'node:test';
import assert from 'node:assert/strict';
import { harness } from './helpers.js';
import { parseEnv } from '../src/config/env.js';
import { createEmailSender } from '../src/email/email-sender.js';

test('ceros iniciales, HMAC y uso único', async () => {
  const h = await harness();
  try {
    await h.auth.register({ email: 'zero@example.com', password: 'Clave de pruebas 2026' });
    assert.equal(h.codes.get('zero@example.com'), '000001');
    const otp = await h.models.Otp.findOne().orFail();
    assert.match(otp.codeHash, /^[a-f0-9]{64}$/);
    assert.equal(JSON.stringify(otp).includes('"code":'), false);
    await h.auth.verifyEmail({ email: 'zero@example.com', code: '000001' });
    await assert.rejects(h.auth.verifyEmail({ email: 'zero@example.com', code: '000001' }), { code: 'INVALID_OTP' });
  } finally { await h.close(); }
});

test('vencimiento exacto y quinto fallo bloquean con el mismo error', async () => {
  const h = await harness();
  try {
    const email = 'expiry@example.com';
    await h.auth.register({ email, password: 'Clave de pruebas 2026' });
    h.advance(600_000);
    await assert.rejects(h.auth.verifyEmail({ email, code: h.codes.get(email)! }), { code: 'INVALID_OTP' });
    await h.auth.register({ email, password: 'Clave de pruebas 2026' });
    for (let i = 0; i < 5; i++) await assert.rejects(h.auth.verifyEmail({ email, code: '999999' }), { code: 'INVALID_OTP' });
    const otp = await h.models.Otp.findOne({ email }).orFail();
    assert.equal(otp.attempts, 5);
    await assert.rejects(h.auth.verifyEmail({ email, code: h.codes.get(email)! }), { code: 'INVALID_OTP' });
    await assert.rejects(h.auth.verifyEmail({ email: 'absent@example.com', code: '000000' }), { code: 'INVALID_OTP' });
    await h.auth.register({ email, password: 'Clave de pruebas 2026' });
    await h.auth.verifyEmail({ email, code: h.codes.get(email)! });
  } finally { await h.close(); }
});

test('configuración rechaza secretos y SMTP parciales; consola restringida', async () => {
  const secrets = { OTP_SECRET: 'a'.repeat(64), JWT_SECRET: 'b'.repeat(64) };
  assert.throws(() => parseEnv({ ...secrets, SMTP_USER: 'test@example.com' }));
  assert.throws(() => parseEnv({ ...secrets, NODE_ENV: 'production' }));
  assert.throws(() => parseEnv({ ...secrets, JWT_SECRET: secrets.OTP_SECRET }));
  assert.throws(() => parseEnv({ ...secrets, HOST: '0.0.0.0' }));
  const config = parseEnv({ ...secrets, NODE_ENV: 'development' });
  const lines: string[] = [];
  const sender = createEmailSender(config, line => lines.push(line));
  await sender.sendOtp('test@example.com', '000001');
  assert.ok(lines[0]?.includes('000001'));
  assert.throws(() => createEmailSender({ ...config, NODE_ENV: 'production' }));
});

