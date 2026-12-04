import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEnv } from '../src/config/env.js';
import { ConfigurationError } from '../src/config/configuration-error.js';
import { preparationFailure, type PreparationStep } from '../src/config/preparation-diagnostics.js';

test('configuración identifica solo nombres de variables y no revela sus valores', () => {
  const sensitive = 'PRIVATE_TEST_VALUE_DO_NOT_LOG';
  assert.throws(() => parseEnv({ OTP_SECRET: sensitive, JWT_SECRET: sensitive, SMTP_PASS: sensitive }), error => {
    assert.ok(error instanceof ConfigurationError);
    const output = preparationFailure(error, 'config');
    assert.ok(output.includes('OTP_SECRET')); assert.ok(output.includes('JWT_SECRET'));
    assert.equal(output.includes(sensitive), false);
    return true;
  });
  assert.equal(new ConfigurationError([sensitive]).message.includes(sensitive), false);
});
test('diagnóstico distingue autenticación, permisos, red e índices sin imprimir errores internos', () => {
  const secret = 'mongodb+srv://private-user:SECRET@private-host.example/hidden';
  const cases: [unknown, PreparationStep, string][] = [
    [{ code: 18, message: secret }, 'connect', 'Autenticación rechazada'],
    [{ code: 8000, message: 'bad auth ' + secret }, 'connect', 'Autenticación rechazada'],
    [{ code: 13, message: secret }, 'prepare', 'Permisos insuficientes'],
    [{ code: 11000, message: secret }, 'prepare', 'Datos duplicados'],
    [{ code: 85, message: secret }, 'prepare', 'Conflicto con un índice'],
    [{ name: 'MongoServerSelectionError', message: secret }, 'connect', 'TODOS los rangos'],
    [{ cause: { code: 'ENOTFOUND' }, message: secret }, 'connect', 'hostname/DNS'],
    [{ name: 'MongoParseError', message: secret }, 'connect', 'Cadena de conexión inválida'],
    [new Error(secret), 'seed', 'catálogo de zonas'],
    [null, 'verify', 'verificación de índices'],
  ];
  for (const [error, step, expected] of cases) {
    const output = preparationFailure(error, step);
    assert.ok(output.includes(expected), output); assert.equal(output.includes(secret), false); assert.equal(output.includes('private-user'), false);
  }
});
