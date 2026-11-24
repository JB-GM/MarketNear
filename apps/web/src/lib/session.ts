import { z } from 'zod';
export const SESSION_KEY = 'marketnear.session.v1';
type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const tokenSchema = z.string().min(1).max(8192);
export class SessionStore {
  token: string | null = null;
  private readonly listeners = new Set<() => void>();
  private storage: StorageLike | undefined;
  constructor(storage?: StorageLike) {
    try { this.storage = storage ?? window.sessionStorage; } catch { /* Solo memoria. */ }
    try {
      const parsed = tokenSchema.safeParse(this.storage?.getItem(SESSION_KEY));
      if (parsed.success) this.token = parsed.data;
    } catch { /* Solo memoria. */ }
  }
  set(token: string) {
    tokenSchema.parse(token);
    this.token = token;
    try { this.storage?.setItem(SESSION_KEY, token); } catch { /* Solo memoria. */ }
    this.listeners.forEach(listener => listener());
  }
  clear(expectedToken?: string) {
    if (expectedToken !== undefined && expectedToken !== this.token) return;
    this.token = null;
    try { this.storage?.removeItem(SESSION_KEY); } catch { /* No bloquear salida. */ }
    this.listeners.forEach(listener => listener());
  }
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  snapshot = () => this.token;
}
