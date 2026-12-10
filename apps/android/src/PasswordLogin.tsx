import { useTheme } from './theme';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { registerSchema, loginSchema, verifyEmailSchema, forgotPasswordSchema, resetPasswordSchema,
  authCodeResponseSchema, passwordResetResponseSchema, sessionResponseSchema } from '@marketnear/shared';
import { type Api, validated } from './api';
import { useTask } from './hooks';
import { BrandMark } from './brand';
import { Button, Field, PasswordField, Notice, Screen} from './ui';
import { openLegal } from './legal';

type Mode = 'login' | 'register' | 'verify' | 'forgot' | 'reset';
export function Login({ api, onLogin, initialMessage = '' }: { api: Api; onLogin: (token: string) => Promise<void>; initialMessage?: string }) {
  const { colors, styles } = useTheme();
  const task = useTask();
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState(''), [code, setCode] = useState('');
  const [mode, setMode] = useState<Mode>('login'), [message, setMessage] = useState(initialMessage);
  const [remaining, setRemaining] = useState(0);
  useEffect(() => { if (remaining <= 0) return; const timer = setTimeout(() => setRemaining(n => n - 1), 1000); return () => clearTimeout(timer); }, [remaining]);
  function changeMode(next: Mode) {
    setMode(next); setPassword(''); setConfirm(''); setCode(''); setMessage(''); task.setError('');
  }
  async function issue() {
    const registering = mode === 'register' || mode === 'verify';
    if (registering && password !== confirm) throw new Error('Las contraseñas no coinciden.');
    const json = registering
      ? validated(registerSchema, { email, password }, 'Escribe un correo válido y una contraseña de 12 a 128 caracteres.')
      : validated(forgotPasswordSchema, { email }, 'Escribe un correo válido.');
    const result = await api.request(registering ? '/auth/register' : '/auth/forgot-password', authCodeResponseSchema, { method: 'POST', json });
    setEmail(json.email); setCode(''); setMode(registering ? 'verify' : 'reset'); setRemaining(60); setMessage(result.message);
  }
  async function submit() {
    setMessage('');
    if (mode === 'register' || mode === 'forgot') return issue();
    if (mode === 'reset') {
      if (password !== confirm) throw new Error('Las contraseñas no coinciden.');
      const json = validated(resetPasswordSchema, { email, code, password }, 'Escribe seis dígitos y una contraseña de 12 a 128 caracteres.');
      const result = await api.request('/auth/reset-password', passwordResetResponseSchema, { method: 'POST', json });
      changeMode('login'); setMessage(result.message); return;
    }
    const json = mode === 'verify'
      ? validated(verifyEmailSchema, { email, code }, 'Escribe los seis dígitos.')
      : validated(loginSchema, { email, password }, 'Escribe tu correo y contraseña.');
    const result = await api.request(mode === 'verify' ? '/auth/verify-email' : '/auth/login', sessionResponseSchema, { method: 'POST', json });
    setPassword(''); setConfirm(''); setCode(''); await onLogin(result.accessToken);
  }
  const labels: Record<Mode, string> = { login: 'Entrar', register: 'Crear cuenta', verify: 'Confirmar correo', forgot: 'Enviar código', reset: 'Guardar contraseña' };
  const needsCode = mode === 'verify' || mode === 'reset';
  return <Screen title="Bienvenido a MarketNear" subtitle="Encuentra algo que necesitas. Comparte algo que alguien busca. Todo cerca de ti."><View style={{ alignItems: 'center', paddingVertical: 8 }}><BrandMark size={104}/></View><View style={styles.card}>
    <Text accessibilityRole="header" style={styles.title}>{labels[mode]}</Text>
    {mode === 'register' && <Text style={styles.sub}>Usa una contraseña de 12 a 128 caracteres. Te enviaremos un código para confirmar tu correo.</Text>}
    {mode === 'forgot' && <Text style={styles.sub}>Recupera tu contraseña o crea la primera contraseña de tu cuenta anterior mediante un código por correo.</Text>}
    {needsCode ? <><Text style={styles.sub}>Revisa {email} y spam. El código dura 10 minutos.</Text><Field label="Código de 6 dígitos" value={code} onChangeText={setCode} maxLength={6} keyboardType="number-pad" autoComplete="one-time-code" editable={!task.busy}/></>
      : <Field label="Correo electrónico" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} editable={!task.busy}/>}
    {(mode === 'login' || mode === 'register' || mode === 'reset') && <PasswordField label={mode === 'reset' ? 'Nueva contraseña' : 'Contraseña'} autoCapitalize="none" autoCorrect={false} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} maxLength={128} value={password} onChangeText={setPassword} editable={!task.busy}/>}
    {(mode === 'register' || mode === 'reset') && <PasswordField label="Confirmar contraseña" autoCapitalize="none" autoCorrect={false} autoComplete="new-password" maxLength={128} value={confirm} onChangeText={setConfirm} editable={!task.busy}/>}
    {mode === 'register' && <Text style={styles.sub}>Al crear tu cuenta aceptas los <Text accessibilityRole="link" style={{ color: colors.blue, textDecorationLine: 'underline' }} onPress={() => openLegal('terminos')}>Términos y condiciones</Text> y el <Text accessibilityRole="link" style={{ color: colors.blue, textDecorationLine: 'underline' }} onPress={() => openLegal('privacidad')}>Aviso de privacidad</Text>.</Text>}
    <Notice text={task.error}/>{!!message && <Text accessibilityLiveRegion="polite" style={styles.sub}>{message}</Text>}
    <Button title={task.busy ? 'Un momento…' : labels[mode]} disabled={task.busy} onPress={() => void task.run(submit)}/>
    {needsCode && <Button title={remaining > 0 ? 'Reenviar en ' + remaining + ' s' : 'Reenviar código'} secondary disabled={task.busy || remaining > 0} onPress={() => void task.run(issue)}/>}
    {needsCode && <Button title="Corregir correo" secondary disabled={task.busy} onPress={() => changeMode(mode === 'verify' ? 'register' : 'forgot')}/>}
    {mode === 'login' ? <><Button title="Crear cuenta" secondary disabled={task.busy} onPress={() => changeMode('register')}/><Button title="Olvidé mi contraseña" secondary disabled={task.busy} onPress={() => changeMode('forgot')}/></>
      : <Button title="Volver a iniciar sesión" secondary disabled={task.busy} onPress={() => changeMode('login')}/>}
  </View></Screen>;
}
