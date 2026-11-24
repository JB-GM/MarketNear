import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { meResponseSchema, profileSchema, requestOtpResponseSchema, requestOtpSchema, verifyOtpResponseSchema, verifyOtpSchema, type PublicUser, type PublicZone } from '@marketnear/shared';
import { type Api, validated } from './api';
import { useTask } from './hooks';
import { Button, Choice, Field, Notice, Screen, styles } from './ui';

export function Login({ api, onLogin }: { api: Api; onLogin: (token: string) => Promise<void> }) {
  const task = useTask();
  const [email, setEmail] = useState('');
  const [issued, setIssued] = useState('');
  const [code, setCode] = useState('');
  const [retryAt, setRetryAt] = useState(0);
  const [now, setNow] = useState(Date.now);
  const remaining = Math.max(0, Math.ceil((retryAt - now) / 1000));
  useEffect(() => {
    if (!issued || remaining <= 0) return;
    const timer = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [issued, remaining, now]);
  const request = () => void task.run(async () => {
    const body = validated(requestOtpSchema, { email: issued || email }, 'Escribe un correo válido.');
    await api.request('/auth/request-otp', requestOtpResponseSchema, { method: 'POST', json: body });
    setIssued(body.email); setCode(''); setNow(Date.now()); setRetryAt(Date.now() + 60_000);
  });
  return <Screen title="MarketNear" subtitle="Compra, vende y conecta con personas cerca de ti.">
    <View style={styles.card}>
      {issued ? <>
        <Text style={styles.sub}>Escribe el código de seis dígitos solicitado para {issued}.</Text>
        <Field label="Código" value={code} onChangeText={setCode} maxLength={6} keyboardType="number-pad" autoComplete="one-time-code" editable={!task.busy}/>
        <Notice text={task.error}/>
        <Button title={task.busy ? 'Comprobando…' : 'Entrar'} disabled={task.busy} onPress={() => void task.run(async () => {
          const body = validated(verifyOtpSchema, { email: issued, code }, 'Escribe los seis dígitos.');
          const result = await api.request('/auth/verify-otp', verifyOtpResponseSchema, { method: 'POST', json: body });
          await onLogin(result.accessToken);
        })}/>
        <Button title={remaining ? 'Reenviar en ' + remaining + ' s' : 'Reenviar código'} disabled={task.busy || remaining > 0} secondary onPress={request}/>
        <Button title="Cambiar correo" secondary disabled={task.busy} onPress={() => { setIssued(''); task.setError(''); }}/>
      </> : <>
        <Field label="Correo electrónico" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} editable={!task.busy}/>
        <Notice text={task.error}/>
        <Button title={task.busy ? 'Solicitando…' : 'Recibir código'} disabled={task.busy} onPress={request}/>
      </>}
    </View>
  </Screen>;
}

export function Profile({ api, user, zones, saved, logout }: {
  api: Api; user: PublicUser; zones: PublicZone[]; saved: (user: PublicUser) => void; logout: () => Promise<void>;
}) {
  const task = useTask();
  const [name, setName] = useState(user.name ?? '');
  const [zone, setZone] = useState(user.zoneId ?? '');
  const [ok, setOk] = useState(false);
  return <Screen title={user.zoneId && user.name ? 'Mi perfil' : 'Completa tu perfil'} subtitle="Tu ubicación se muestra como un rango aproximado.">
    <View style={styles.card}>
      <Field label="Nombre" value={name} onChangeText={setName} maxLength={80} editable={!task.busy}/>
      <Choice label="Zona" value={zone} choices={zones.map(z => ({ value: z.id, label: z.name }))} onChange={setZone}/>
      <Notice text={task.error}/>
      {ok && <Text accessibilityLiveRegion="polite" style={styles.sub}>Cambios guardados.</Text>}
      <Button title="Guardar perfil" disabled={task.busy} onPress={() => void task.run(async () => {
        setOk(false);
        const body = validated(profileSchema, { name, zoneId: zone }, 'Escribe un nombre y elige una zona.');
        saved((await api.request('/me', meResponseSchema, { method: 'PATCH', json: body })).user);
        setOk(true);
      })}/>
    </View>
    <Button title="Cerrar sesión" secondary disabled={task.busy} onPress={() => void task.run(logout)}/>
  </Screen>;
}
