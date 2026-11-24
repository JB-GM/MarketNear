import type { ZodType } from 'zod';
import { errorResponseSchema } from '@marketnear/shared';
import type { SessionStore } from './session.js';
export class ApiError extends Error {
  constructor(message: string, readonly status = 0, readonly code = 'NETWORK_ERROR', readonly retryAfter = 0) { super(message); }
}
export class ApiClient {
  constructor(readonly session: SessionStore, private readonly fetcher: typeof fetch = (...args) => fetch(...args)) {}
  async request<T>(path: string, schema: ZodType<T>, options: {
    method?: string; body?: unknown; signal?: AbortSignal;
  } = {}): Promise<T> {
    if (!path.startsWith('/') || path.startsWith('//') || path.includes('://')) throw new Error('Ruta de API inválida.');
    const token = this.session.token;
    const headers = new Headers();
    if (token) headers.set('Authorization', 'Bearer ' + token);
    const init: RequestInit = { method: options.method ?? 'GET', headers, cache: 'no-store' };
    if (options.signal) init.signal = options.signal;
    if (options.body instanceof FormData) init.body = options.body;
    else if (options.body !== undefined) { headers.set('Content-Type', 'application/json'); init.body = JSON.stringify(options.body); }
    let response: Response;
    try { response = await this.fetcher('/api' + path, init); }
    catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw error;
      throw new ApiError('No pudimos conectar. Comprueba que la API esté activa e intenta de nuevo.');
    }
    if (response.status === 401 && token) this.session.clear(token);
    let body: unknown;
    try { body = response.status === 204 ? undefined : await response.json(); }
    catch { throw new ApiError('Recibimos una respuesta inesperada. Intenta de nuevo.', response.status, 'INVALID_RESPONSE'); }
    if (!response.ok) {
      const safe = errorResponseSchema.safeParse(body);
      const rawRetry = Number(response.headers.get('Retry-After'));
      const retry = Number.isFinite(rawRetry) ? Math.max(0, Math.min(rawRetry, 3600)) : 0;
      const message = safe.success ? safe.data.error.message : 'No se pudo completar la solicitud.';
      throw new ApiError(message + (response.status === 429 && retry ? ' Espera ' + Math.ceil(retry) + ' segundos.' : ''),
        response.status, safe.success ? safe.data.error.code : 'REQUEST_FAILED', retry);
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new ApiError('La respuesta no tiene el formato esperado. Vuelve a intentarlo.', 0, 'INVALID_RESPONSE');
    return parsed.data;
  }
}
