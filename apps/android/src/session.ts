export function readStoredSession(raw: string | null, origin: string): string | null {
  try {
    const saved: unknown = JSON.parse(raw ?? 'null');
    if (saved && typeof saved === 'object' && 'origin' in saved && saved.origin === origin &&
        'token' in saved && typeof saved.token === 'string' && saved.token.length > 0) return saved.token;
  } catch { /* Una sesión dañada vuelve al acceso; nunca bloquear el arranque. */ }
  return null;
}
