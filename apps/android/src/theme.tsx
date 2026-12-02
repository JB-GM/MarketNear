import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createStyles } from './tokens';

export type ThemePreference = 'system' | 'light' | 'dark';
export const palettes = {
  light: { background: '#f1f6fd', surface: '#ffffff', tonal: '#e0edff', blue: '#165ca3', ink: '#172c43', muted: '#51657c', line: '#c6d5e6', error: '#a52835', success: '#216243', errorSurface: '#ffebef', successSurface: '#e2f5e9', onPrimary: '#ffffff', accent: '#805100', accentSurface: '#fff0cc' },
  dark: { background: '#0c1424', surface: '#162238', tonal: '#233b5e', blue: '#9acaff', ink: '#edf4ff', muted: '#b0c1d8', line: '#3c506c', error: '#ffb3bd', success: '#91dfb4', errorSurface: '#4c2230', successSurface: '#193e32', onPrimary: '#102e50', accent: '#ffda8a', accentSurface: '#44351e' },
};
export type Palette = typeof palettes.light;
const key = 'marketnear.appearance.v1';
const fallback = { preference: 'system' as ThemePreference, dark: false, colors: palettes.light, styles: createStyles(palettes.light), error: '', setPreference: (_value: ThemePreference) => {} };
const ThemeContext = createContext(fallback);
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const writes = useRef<Promise<void>>(Promise.resolve());
  const [preference, setValue] = useState<ThemePreference>('system');
  const [error, setError] = useState('');
  const [restored, setRestored] = useState(false);
  useEffect(() => { let active = true; void SecureStore.getItemAsync(key).then(value => {
    if (active && (value === 'light' || value === 'dark' || value === 'system')) setValue(value);
  }).catch(() => { if (active) setError('No pudimos leer tu tema guardado.'); }).finally(() => { if (active) setRestored(true); }); return () => { active = false; }; }, []);
  useEffect(() => {
    if (!restored) return;
    let active = true;
    const write = writes.current.catch(() => {}).then(() => SecureStore.setItemAsync(key, preference));
    writes.current = write;
    void write.then(() => { if (active) setError(''); }).catch(() => { if (active) setError('El tema se aplicó, pero no pudimos guardarlo en este dispositivo.'); });
    return () => { active = false; };
  }, [preference, restored]);
  const dark = preference === 'dark' || (preference === 'system' && system === 'dark');
  const colors = dark ? palettes.dark : palettes.light;
  const styles = useMemo(() => createStyles(colors), [colors]);
  return <ThemeContext.Provider value={{ preference, dark, colors, styles, error, setPreference: setValue }}>{restored ? children : null}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
