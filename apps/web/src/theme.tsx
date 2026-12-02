import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
export type ThemePreference = 'system' | 'light' | 'dark';
const key = 'marketnear.appearance.v1';
const ThemeContext = createContext({ preference: 'system' as ThemePreference, setPreference: (_value: ThemePreference) => {}, error: '' });
function readTheme(): ThemePreference {
  try { const saved = window.localStorage.getItem(key); if (saved === 'light' || saved === 'dark') return saved; } catch { /* Browsers may block storage. */ }
  return 'system';
}
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference>(readTheme);
  const [error, setError] = useState('');
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const apply = () => { document.documentElement.dataset.theme = preference === 'system' ? (media?.matches ? 'dark' : 'light') : preference; };
    apply(); media?.addEventListener('change', apply);
    try { window.localStorage.setItem(key, preference); setError(''); } catch { setError('El tema se aplicó, pero este navegador no permite guardarlo.'); }
    return () => media?.removeEventListener('change', apply);
  }, [preference]);
  useEffect(() => {
    const sync = (event: StorageEvent) => { if (event.key === key || event.key === null) setPreference(readTheme()); };
    window.addEventListener('storage', sync); return () => window.removeEventListener('storage', sync);
  }, []);
  return <ThemeContext.Provider value={{ preference, setPreference, error }}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
