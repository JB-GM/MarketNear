import { errorResponseSchema } from '@marketnear/shared';
import type { ZodType } from 'zod';

export class ApiError extends Error {
  constructor(message: string, readonly status = 0, readonly retryAfter = 0) { super(message); }
}

type Options = { method?: string; json?: unknown; form?: FormData; signal?: AbortSignal };
export class Api {
  constructor(readonly origin: string, private readonly token: () => string | null,
    private readonly expired: (token: string) => void, private readonly send: typeof fetch = fetch) {}

  async request<T>(path: string, schema: ZodType<T>, options: Options = {}): Promise<T> {
    if (!path.startsWith('/') || path.includes('\\') || path.startsWith('//')) throw new Error('Ruta de API inválida.');
    const used = this.token();
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (used) headers.Authorization = 'Bearer ' + used;
    if (options.json !== undefined) headers['Content-Type'] = 'application/json';
    const controller = new AbortController();
    const cancel = () => controller.abort();
    if (options.signal?.aborted) cancel();
    options.signal?.addEventListener('abort', cancel);
    const timer = setTimeout(cancel, options.form ? 90_000 : 12_000);
    try {
      const response = await this.send(this.origin + '/api' + path, {
        method: options.method ?? 'GET', headers, signal: controller.signal,
        body: options.form ?? (options.json === undefined ? undefined : JSON.stringify(options.json)),
      });
      if (response.status === 401 && used && used === this.token()) this.expired(used);
      const data: unknown = response.status === 204 ? undefined : await response.json().catch(() => null);
      if (!response.ok) {
        const error = errorResponseSchema.safeParse(data);
        const retry = Number(response.headers.get('Retry-After'));
        const wait = Number.isFinite(retry) ? Math.max(0, Math.min(3600, retry)) : 0;
        const message = error.success ? error.data.error.message : 'No pudimos completar la solicitud.';
        throw new ApiError(message + (response.status === 429 && wait ? ' Espera ' + Math.ceil(wait) + ' segundos.' : ''), response.status, wait);
      }
      const result = schema.safeParse(data);
      if (!result.success) throw new ApiError('La API respondió con datos incompatibles.');
      return result.data;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (options.signal?.aborted) throw error;
      throw new ApiError(controller.signal.aborted
        ? 'La solicitud tardó demasiado. Comprueba la conexión antes de reintentar.'
        : 'No pudimos conectar con MarketNear. Revisa tu conexión a Internet e intenta de nuevo.');
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', cancel);
    }
  }
}

export function validated<T>(schema: ZodType<T>, input: unknown, message: string): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new Error(message);
  return result.data;
}
