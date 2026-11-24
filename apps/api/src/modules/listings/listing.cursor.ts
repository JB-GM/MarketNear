import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cursorPayloadSchema } from '@marketnear/shared';
import { AppError } from '../../middleware/error.js';
export function cursorScope(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}
function sign(body: string, secret: string) {
  return createHmac('sha256', Buffer.from(secret, 'hex')).update('listing-cursor:' + body).digest('hex');
}
export function encodeCursor(createdAt: Date, id: string, scope: string, secret: string) {
  const body = Buffer.from(JSON.stringify({ createdAt: createdAt.toISOString(), id, scope })).toString('base64url');
  return body + '.' + sign(body, secret);
}
export function decodeCursor(token: string, scope: string, secret: string) {
  try {
    const [body, signature] = token.split('.');
    if (!body || !signature) throw new Error();
    const expected = Buffer.from(sign(body, secret), 'hex');
    const supplied = Buffer.from(signature, 'hex');
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) throw new Error();
    const payload = cursorPayloadSchema.parse(JSON.parse(Buffer.from(body, 'base64url').toString('utf8')));
    if (payload.scope !== scope) throw new Error();
    return { createdAt: new Date(payload.createdAt), id: payload.id };
  } catch { throw new AppError(400, 'INVALID_INPUT', 'Cursor inválido para esta consulta.'); }
}

