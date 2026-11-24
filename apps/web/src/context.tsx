import { createContext, useContext, useEffect, useRef, useState, type DependencyList } from 'react';
import type { PublicUser, PublicZone } from '@marketnear/shared';
import type { ApiClient } from './lib/api.js';
import type { ZodType } from 'zod';
type Context = { api: ApiClient; user: PublicUser; zones: PublicZone[]; setUser: (user: PublicUser) => void };
export const MarketContext = createContext<Context | null>(null);
export function useMarket() {
  const context = useContext(MarketContext);
  if (!context) throw new Error('Sesión requerida.');
  return context;
}
export function validated<T>(schema: ZodType<T>, input: unknown, message: string): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new Error(message);
  return result.data;
}
export function useTask() {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState('');
  const running = useRef(false), mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function run(action: () => Promise<void>) {
    if (running.current) return false;
    running.current = true; setBusy(true); setError(''); setSuccess('');
    try { await action(); return true; }
    catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : 'No se pudo completar.'); return false; }
    finally { running.current = false; if (mounted.current) setBusy(false); }
  }
  return { busy, error, success, setError, setSuccess, run };
}
export function useLoad<T>(loader: (signal: AbortSignal) => Promise<T>, deps: DependencyList) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ data?: T; error: string; loading: boolean }>({ error: '', loading: true });
  useEffect(() => {
    const controller = new AbortController(); let active = true;
    setState({ error: '', loading: true });
    void Promise.resolve().then(() => loader(controller.signal)).then(data => { if (active) setState({ data, error: '', loading: false }); })
      .catch(e => { if (active && e.name !== 'AbortError') setState({ error: e instanceof Error ? e.message : 'No se pudo cargar.', loading: false }); });
    return () => { active = false; controller.abort(); };
  }, [...deps, version]);
  return { ...state, reload: () => setVersion(v => v + 1) };
}
