import { z } from 'zod';
import { emailSchema } from '@marketnear/shared';
import mongoose from 'mongoose';

const secret = z.string().regex(/^(?:[a-fA-F0-9]{2}){32,}$/, 'Usar al menos 32 bytes aleatorios en hex.');
const optionalText = z.preprocess(v => v === '' ? undefined : v, z.string().min(1).optional());
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.enum(['127.0.0.1', 'localhost', '::1']).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//).optional(),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://127.0.0.1:5173')
    .transform(v => v.split(',').map(s => s.trim()))
    .pipe(z.array(z.enum(['http://localhost:5173', 'http://127.0.0.1:5173'])).min(1)),
  OTP_SECRET: secret, JWT_SECRET: secret,
  UPLOAD_ROOT: optionalText,
  SMTP_USER: optionalText, SMTP_PASS: optionalText,
}).superRefine((value, ctx) => {
  if (value.NODE_ENV === 'production') {
    try {
      const { dbName, credentials } = new mongoose.mongo.MongoClient(value.MONGODB_URI ?? '').options;
      if (!dbName || ['admin', 'local', 'config', 'test'].includes(dbName.toLowerCase()) ||
          !credentials?.username || !credentials.password) throw new Error();
    } catch {
      ctx.addIssue({ code: 'custom', path: ['MONGODB_URI'], message: 'Se requiere una URI autenticada con base de aplicación.' });
    }
  }
  if (value.OTP_SECRET.toLowerCase() === value.JWT_SECRET.toLowerCase()) ctx.addIssue({ code: 'custom', message: 'Secretos separados requeridos.' });
  if (Boolean(value.SMTP_USER) !== Boolean(value.SMTP_PASS)) ctx.addIssue({ code: 'custom', message: 'SMTP incompleto.' });
  if (value.SMTP_USER && !emailSchema.safeParse(value.SMTP_USER).success) ctx.addIssue({ code: 'custom', message: 'SMTP_USER inválido.' });
  if (value.NODE_ENV !== 'development' && !value.SMTP_USER) ctx.addIssue({ code: 'custom', message: 'SMTP requerido fuera de development.' });
}).transform(value => ({
  ...value, MONGODB_URI: value.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/marketnear',
}));
export type Env = z.infer<typeof schema>;
export function parseEnv(input: Record<string, unknown>): Env {
  const result = schema.safeParse(input);
  // Nunca incluir valores de entrada ni errores con posibles secretos.
  if (!result.success) throw new Error('Configuración inválida: revisar .env, secretos y SMTP.');
  return result.data;
}

