import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
import mongoose from 'mongoose';
import { parseEnv } from '../src/config/env.js';
import { createModels, pingDatabase } from '../src/config/database.js';
import { createApp } from '../src/app.js';
import type { EmailSender } from '../src/email/email-sender.js';

export async function harness(options: { sender?: EmailSender; checkDatabase?: () => Promise<void>; env?: Record<string, unknown> } = {}) {
  const suffix = process.pid + '_' + randomBytes(6).toString('hex');
  const databaseName = 'marketnear_test_' + suffix;
  const base = process.env.MONGODB_TEST_URI ?? 'mongodb://127.0.0.1:27017/marketnear_test';
  const parsed = new URL(base);
  if (parsed.protocol !== 'mongodb:' || !['127.0.0.1', 'localhost'].includes(parsed.hostname)
      || parsed.pathname !== '/marketnear_test') {
    throw new Error('Tests requieren Mongo loopback y base marketnear_test; no se modifica otra base.');
  }
  parsed.pathname = '/' + databaseName;
  const connection = await mongoose.createConnection(parsed.toString(), { serverSelectionTimeoutMS: 3000 }).asPromise();
  const models = createModels(connection);
  await Promise.all(Object.values(models).map(model => model.init()));
  const storageRoot = await mkdtemp(join(tmpdir(), 'marketnear-test-'));
  let time = Date.now();
  let sequence = 0;
  const codes = new Map<string, string>();
  const sender = options.sender ?? { async sendOtp(email: string, code: string) { codes.set(email, code); } };
  const config = parseEnv({
    NODE_ENV: 'test', OTP_SECRET: randomBytes(32).toString('hex'),
    JWT_SECRET: randomBytes(32).toString('hex'),
    SMTP_USER: 'test@example.com', SMTP_PASS: 'test-transport-only',
    ...options.env,
  });
  const runtime = createApp({
    config, models, emailSender: sender, now: () => time, storageRoot,
    generateCode: () => String(++sequence).padStart(6, '0'),
    checkDatabase: options.checkDatabase ?? (() => pingDatabase(connection)),
  });
  return {
    ...runtime, config, models, codes, connection, storageRoot,
    advance(ms: number) { time += ms; },
    async close() {
      runtime.close();
      if (connection.name !== databaseName || !/^marketnear_test_\d+_[a-f0-9]+$/.test(connection.name)) {
        throw new Error('No es una base temporal de pruebas.');
      }
      await connection.dropDatabase();
      await connection.close();
      const root = resolve(storageRoot);
      if (dirname(root) !== resolve(tmpdir()) || !basename(root).startsWith('marketnear-test-')) throw new Error('Ruta temporal inválida.');
      await rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    },
  };
}
export type Harness = Awaited<ReturnType<typeof harness>>;

