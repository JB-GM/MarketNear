import { useEffect, useState, type FormEvent } from 'react';
import { registerSchema, loginSchema, verifyEmailSchema, forgotPasswordSchema, resetPasswordSchema,
  authCodeResponseSchema, passwordResetResponseSchema, sessionResponseSchema } from '@marketnear/shared';
import type { ApiClient } from '../lib/api.js';
import { navigate } from '../lib/routes.js';
import { validated, useTask } from '../context.js';
import { Brand, Feedback, Icon } from '../components.js';

type Mode = 'login' | 'register' | 'verify' | 'forgot' | 'reset';
export function Auth({ api }: { api: ApiClient }) {
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState(''), [code, setCode] = useState('');
  const [mode, setMode] = useState<Mode>('login'), [remaining, setRemaining] = useState(0);
  const task = useTask();
  useEffect(() => { if (remaining <= 0) return; const timer = setTimeout(() => setRemaining(n => n - 1), 1000); return () => clearTimeout(timer); }, [remaining]);
  function changeMode(next: Mode) {
    setMode(next); setPassword(''); setConfirm(''); setCode(''); task.setError(''); task.setSuccess('');
  }
  async function issue() {
    const registering = mode === 'register' || mode === 'verify';
    if (registering && password !== confirm) throw new Error('Las contraseñas no coinciden.');
    const body = registering
      ? validated(registerSchema, { email, password }, 'Escribe un correo válido y una contraseña de 12 a 128 caracteres.')
      : validated(forgotPasswordSchema, { email }, 'Escribe un correo electrónico válido.');
    const result = await api.request(registering ? '/auth/register' : '/auth/forgot-password', authCodeResponseSchema, { method: 'POST', body });
    setEmail(body.email); setCode(''); setMode(registering ? 'verify' : 'reset'); setRemaining(60);
    task.setSuccess(result.message);
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    await task.run(async () => {
      if (mode === 'register' || mode === 'forgot') return issue();
      if (mode === 'reset') {
        if (password !== confirm) throw new Error('Las contraseñas no coinciden.');
        const body = validated(resetPasswordSchema, { email, code, password }, 'Escribe los seis dígitos y una contraseña de 12 a 128 caracteres.');
        const result = await api.request('/auth/reset-password', passwordResetResponseSchema, { method: 'POST', body });
        changeMode('login'); task.setSuccess(result.message); return;
      }
      const body = mode === 'verify'
        ? validated(verifyEmailSchema, { email, code }, 'Escribe los seis dígitos del código.')
        : validated(loginSchema, { email, password }, 'Escribe tu correo y contraseña.');
      const result = await api.request(mode === 'verify' ? '/auth/verify-email' : '/auth/login', sessionResponseSchema, { method: 'POST', body });
      setPassword(''); setConfirm(''); setCode(''); navigate('explorar'); api.session.set(result.accessToken);
    });
  }
  const titles: Record<Mode, string> = { login: 'Qué gusto verte de nuevo.', register: 'Crea tu cuenta.', verify: 'Confirma tu correo.', forgot: 'Recupera tu cuenta.', reset: 'Elige tu nueva contraseña.' };
  const buttons: Record<Mode, string> = { login: 'Entrar a MarketNear', register: 'Crear cuenta', verify: 'Confirmar correo', forgot: 'Enviar código', reset: 'Guardar contraseña' };
  const needsPassword = mode === 'login' || mode === 'register' || mode === 'reset';
  const needsCode = mode === 'verify' || mode === 'reset';
  return <div className="auth-layout"><section className="auth-story"><a className="brand-link" href="#/explorar"><Brand/></a>
    <div className="story-content"><span className="small-badge"><span className="dot"/>HUAUCHINANGO & XICOTEPEC</span><h1>Eso que buscas<br/> puede estar<br/> <em>muy cerca.</em></h1><p>Descubre artículos, encuentra servicios y conecta con las personas de tu comunidad.</p>
      <div className="neighborhood" aria-hidden="true"><span className="orbit orbit-one"/><span className="orbit orbit-two"/><div className="neighborhood-center"><Icon name="leaf" size={42}/></div><span className="floating-tag tag-one"><Icon name="bag"/>Un nuevo hogar</span><span className="floating-tag tag-two"><Icon name="pin"/>A la vuelta de ti</span><span className="floating-tag tag-three"><Icon name="chat"/>Una buena conversación</span></div>
    </div><div className="story-footer"><Icon name="pin" size={16}/>Hecho para conectar en Puebla.</div>
  </section><section className="auth-panel"><div className="auth-card"><span className="eyebrow">BIENVENIDO A TU COMUNIDAD</span><h2>{titles[mode]}</h2>
    <p className="subtle">{needsCode ? <>Revisa el correo <strong>{email}</strong> y la carpeta de spam. El código dura 10 minutos.</> : mode === 'forgot' ? 'Te enviaremos un código para recuperar tu contraseña. Si tu cuenta antes usaba solo códigos, también puedes crear tu primera contraseña aquí.' : mode === 'register' ? 'Usa una contraseña de 12 a 128 caracteres. Después confirmaremos tu correo.' : 'Entra con tu correo y contraseña.'}</p>
    <form onSubmit={submit} aria-describedby="auth-feedback">
      {!needsCode && <label>Correo electrónico<input autoComplete="email" type="email" required maxLength={254} placeholder="tu@correo.com" value={email} onChange={e => setEmail(e.target.value)} disabled={task.busy}/></label>}
      {needsCode && <label>Código de 6 dígitos<input autoFocus className="otp-input" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" required maxLength={6} value={code} onChange={e => setCode(e.target.value)} disabled={task.busy}/></label>}
      {needsPassword && <label>{mode === 'reset' ? 'Nueva contraseña' : 'Contraseña'}<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'login' ? 1 : 12} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} disabled={task.busy}/></label>}
      {(mode === 'register' || mode === 'reset') && <label>Confirmar contraseña<input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={confirm} onChange={e => setConfirm(e.target.value)} disabled={task.busy}/></label>}
      {mode === 'register' && <p className="legal-consent">Al crear tu cuenta aceptas los <a href="#/terminos" target="_blank" rel="noopener">Términos y condiciones</a> y el <a href="#/privacidad" target="_blank" rel="noopener">Aviso de privacidad</a>.</p>}
      <div id="auth-feedback"><Feedback error={task.error} success={task.success}/></div>
      <button className="button wide" disabled={task.busy}>{task.busy ? 'Un momento…' : buttons[mode]}<Icon name="arrow"/></button>
    </form>
    <div className="auth-options">
      {needsCode && <button className="text-button" disabled={task.busy || remaining > 0} onClick={() => void task.run(issue)}>{remaining > 0 ? 'Reenviar en ' + remaining + ' s' : 'Reenviar código'}</button>}
      {mode === 'login' && <><button className="text-button" disabled={task.busy} onClick={() => changeMode('register')}>Crear cuenta</button><button className="text-button" disabled={task.busy} onClick={() => changeMode('forgot')}>Olvidé mi contraseña</button></>}
      {mode !== 'login' && <button className="text-button" disabled={task.busy} onClick={() => changeMode('login')}>Volver a iniciar sesión</button>}
    </div>
    <div className="privacy-note"><Icon name="leaf"/><p>Tu zona, sin compartir tu ubicación exacta.<br/>Sin GPS. Tú eliges dónde conectar.</p></div>
    <p className="auth-legal"><a href="#/privacidad">Aviso de privacidad</a> · <a href="#/terminos">Términos y condiciones</a></p>
  </div><p className="auth-location">Una comunidad. Muchas posibilidades.</p></section></div>;
}
