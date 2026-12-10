import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderOtpEmail } from '../src/email/email-template.js';

test('correo de código: HTML con marca, texto plano equivalente y enlace al aviso de privacidad', () => {
  const verify = renderOtpEmail('123456', 'verify-email', 'https://marketnear.onrender.com/');
  assert.match(verify.subject, /confirmar tu correo/);
  assert.match(verify.html, /^<!doctype html>/);
  assert.match(verify.html, /Market<span[^>]*>Near<\/span>/);
  assert.match(verify.html, />123456</);
  assert.match(verify.html, /href="https:\/\/marketnear\.onrender\.com\/#\/privacidad"/);
  assert.match(verify.text, /Tu código: 123456/);
  assert.match(verify.text, /Vence en 10 minutos/);
  assert.match(verify.text, /Aviso de privacidad: https:\/\/marketnear\.onrender\.com\/#\/privacidad/);
  const reset = renderOtpEmail('000001', 'reset-password');
  assert.match(reset.subject, /restablecer tu contraseña/);
  assert.match(reset.html, /Restablece tu contraseña/);
  assert.doesNotMatch(reset.html, /privacidad"/);
  assert.doesNotMatch(reset.text, /Aviso de privacidad/);
  assert.throws(() => renderOtpEmail('12a456', 'verify-email'));
  assert.throws(() => renderOtpEmail('<b>12</b>', 'verify-email'));
});
