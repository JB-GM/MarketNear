import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testServerOrigin } from '../src/connection-policy';
const { androidConfig } = require('../build-config.cjs');
test('el selector de pruebas acepta HTTPS y rechaza HTTP público, rutas y credenciales', () => {
  assert.equal(testServerOrigin(' https://marketnear-test.onrender.com/ '), 'https://marketnear-test.onrender.com');
  assert.equal(testServerOrigin('http://192.168.1.20:3000'), 'http://192.168.1.20:3000');
  for (const value of ['http://public.example', 'https://user:secret@api.example', 'https://api.example/api', 'https://api.example?token=secret', 'https://api.example#fragment', 'javascript:alert(1)']) assert.throws(() => testServerOrigin(value));
  assert.equal(androidConfig({ MARKETNEAR_ANDROID_TEST: '1' }).extra.internalTest, true);
  assert.equal(androidConfig({ EXPO_PUBLIC_API_URL: 'https://api.example' }).extra.internalTest, false);
});
