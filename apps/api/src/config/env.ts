import { ConfigurationError } from './configuration-error.js';
import { z } from 'zod';
import { emailSchema } from '@marketnear/shared';
import { isIP } from 'node:net';
import { isAbsolute } from 'node:path';
import mongoose from 'mongoose';

const secret = z.string().regex(/^(?:[a-fA-F0-9]{2}){32,}$/, 'Usar al menos 32 bytes aleatorios en hex.');
const optionalText = z.preprocess(v => v === '' ? undefined : v, z.string().min(1).optional());
const localHosts = ['127.0.0.1', 'localhost', '[::1]'];
function validOrigin(input: string, production: boolean): boolean {
  try {
    const url = new URL(input);
    if (url.origin !== input || url.username || url.password) return false;
    if (production) return url.protocol === 'https:' && !localHosts.includes(url.hostname);
    return url.protocol === 'https:' || (url.protocol === 'http:' && localHosts.includes(url.hostname));
  } catch { return false; }
}
function validProxy(input: string): boolean {
  if (input === 'loopback') return true;
  const parts = input.split('/');
  const version = isIP(parts[0]!);
  if (!version || parts.length > 2) return false;
  return parts.length === 1 || (/^\d+$/.test(parts[1]!) && Number(parts[1]) > 0 && Number(parts[1]) <= (version === 4 ? 32 : 128));
}
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.enum(['127.0.0.1', 'localhost', '::1', '0.0.0.0', '::']).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//).optional(),
  PUBLIC_ORIGIN: optionalText,
  WEB_ROOT: optionalText,
  RENDER: z.enum(['true', 'false']).optional(),
  CORS_ORIGINS: optionalText,
  TRUST_PROXY: z.string().default('none'),
  OTP_SECRET: secret, JWT_SECRET: secret,
  UPLOAD_ROOT: optionalText,
  SMTP_USER: optionalText, SMTP_PASS: optionalText,
}).superRefine((value, ctx) => {
  const production = value.NODE_ENV === 'production';
  const problem = (field: string, message: string) => ctx.addIssue({ code: 'custom', path: [field], message });
  if (production) {
    try {
      const { dbName, credentials } = new mongoose.mongo.MongoClient(value.MONGODB_URI ?? '').options;
      if (!dbName || ['admin', 'local', 'config', 'test'].includes(dbName.toLowerCase()) ||
          !credentials?.username || !credentials.password) throw new Error();
    } catch { problem('MONGODB_URI', 'Se requiere una URI autenticada con base de aplicación.'); }
    if (!value.PUBLIC_ORIGIN || !validOrigin(value.PUBLIC_ORIGIN, true)) problem('PUBLIC_ORIGIN', 'Se requiere un origen público HTTPS.');
    if (!value.UPLOAD_ROOT || !isAbsolute(value.UPLOAD_ROOT)) problem('UPLOAD_ROOT', 'Se requiere una ruta absoluta persistente.');
  } else if (['0.0.0.0', '::'].includes(value.HOST)) {
    problem('HOST', 'Desarrollo y pruebas deben escuchar en loopback.');
  }
  if (value.PUBLIC_ORIGIN && !validOrigin(value.PUBLIC_ORIGIN, production)) problem('PUBLIC_ORIGIN', 'Origen inválido.');
  const origins = value.CORS_ORIGINS?.split(',').map(origin => origin.trim());
  if (origins && (origins.length > 10 || origins.some(origin => !validOrigin(origin, production)))) problem('CORS_ORIGINS', 'Lista de orígenes inválida.');
  if (value.WEB_ROOT && !isAbsolute(value.WEB_ROOT)) problem('WEB_ROOT', 'Ruta absoluta del cliente compilado requerida.');
  if (value.TRUST_PROXY === 'render' && (!production || value.RENDER !== 'true' || value.HOST !== '0.0.0.0')) problem('TRUST_PROXY', 'El proxy Render solo se admite en su entorno de producción.');
  if (value.TRUST_PROXY !== 'none' && value.TRUST_PROXY !== 'render') {
    const proxies = value.TRUST_PROXY.split(',').map(proxy => proxy.trim());
    if (proxies.length > 10 || proxies.some(proxy => !validProxy(proxy))) problem('TRUST_PROXY', 'Indica direcciones o subredes concretas de proxies confiables.');
  }
  if (value.OTP_SECRET.toLowerCase() === value.JWT_SECRET.toLowerCase()) problem('JWT_SECRET', 'Secretos separados requeridos.');
  if (Boolean(value.SMTP_USER) !== Boolean(value.SMTP_PASS)) problem('SMTP_USER', 'SMTP incompleto.');
  if (value.SMTP_USER && !emailSchema.safeParse(value.SMTP_USER).success) problem('SMTP_USER', 'SMTP_USER inválido.');
  if (value.NODE_ENV !== 'development' && !value.SMTP_USER) problem('SMTP_USER', 'SMTP requerido fuera de development.');
}).transform(value => ({
  ...value,
  MONGODB_URI: value.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/marketnear',
  CORS_ORIGINS: value.CORS_ORIGINS?.split(',').map(origin => origin.trim())
    ?? (value.NODE_ENV === 'production' ? [value.PUBLIC_ORIGIN!] : ['http://localhost:5173', 'http://127.0.0.1:5173']),
  TRUST_PROXY: value.TRUST_PROXY === 'render' ? 1 as const : value.TRUST_PROXY === 'none' ? false as const : value.TRUST_PROXY.split(',').map(proxy => proxy.trim()),
}));
export type Env = z.infer<typeof schema>;
export function parseEnv(input: Record<string, unknown>): Env {
  const result = schema.safeParse(input);
  if (!result.success) throw new ConfigurationError(result.error.issues.map(issue => String(issue.path[0] ?? '')));
  return result.data;
}
