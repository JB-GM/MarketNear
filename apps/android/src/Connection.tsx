import { useEffect, useState, type ReactNode } from 'react';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Text, View } from 'react-native';
import { Button, Field, Loading, Notice, Screen } from './ui';
import { useTheme } from './theme';
import { testServerOrigin } from './connection-policy';

const key = 'marketnear.test-server.v1';
const defaultOrigin = String(Constants.expoConfig?.extra?.apiOrigin ?? '');
const internal = Constants.expoConfig?.extra?.internalTest === true;
export function Connection({ children }: { children: (origin: string, configure?: () => void) => ReactNode }) {
  const { styles } = useTheme();
  const [origin, setOrigin] = useState(defaultOrigin), [input, setInput] = useState(defaultOrigin);
  const [ready, setReady] = useState(!internal), [editing, setEditing] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    if (!internal) return;
    let active = true;
    void SecureStore.getItemAsync(key).then(value => { if (active && value) { const validated = testServerOrigin(value); setOrigin(validated); setInput(validated); } })
      .catch(() => { if (active) setError('No pudimos recuperar el servidor guardado. Puedes configurarlo de nuevo.'); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);
  if (!ready) return <Loading/>;
  if (internal && (editing || !origin)) return <Screen title="Servidor de pruebas" subtitle="Usa la dirección compartida por el responsable de MarketNear.">
    <View style={styles.card}><Text style={styles.sub}>Para probar desde otros teléfonos, introduce la dirección HTTPS de Render. «127.0.0.1» solo funciona con el túnel USB configurado; no apunta a tu computadora desde otro teléfono.</Text>
      <Field label="Dirección del servidor" value={input} onChangeText={setInput} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://tu-api.onrender.com" editable={!busy}/><Notice text={error}/>
      <Button title={busy ? 'Guardando…' : 'Guardar y continuar'} disabled={busy} onPress={() => { setBusy(true); setError(''); void (async () => {
        const next = testServerOrigin(input);
        if (next !== origin) { await SecureStore.deleteItemAsync('marketnear.session.v1'); await SecureStore.setItemAsync(key, next); }
        setOrigin(next); setEditing(false);
      })().catch(reason => setError(reason instanceof Error ? reason.message : 'No pudimos guardar el servidor.')).finally(() => setBusy(false)); }}/>
      {!!origin && <Button title="Cancelar" secondary disabled={busy} onPress={() => setEditing(false)}/>}
    </View>
  </Screen>;
  return <>{children(origin, internal ? () => { setInput(origin); setError(''); setEditing(true); } : undefined)}</>;
}
