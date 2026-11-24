import { useEffect, useState, type FormEvent } from 'react';
import { requestOtpSchema, requestOtpResponseSchema, verifyOtpSchema, verifyOtpResponseSchema } from '@marketnear/shared';
import type { ApiClient } from '../lib/api.js';
import { navigate } from '../lib/routes.js';
import { validated, useTask } from '../context.js';
import { Brand, Feedback, Icon } from '../components.js';
export function Auth({ api }: { api: ApiClient }) {
  const [email, setEmail] = useState(''), [code, setCode] = useState(''), [step, setStep] = useState<'email' | 'code'>('email');
  const [remaining, setRemaining] = useState(0); const task = useTask();
  useEffect(() => { if (remaining <= 0) return; const timer = setTimeout(() => setRemaining(n => n - 1), 1000); return () => clearTimeout(timer); }, [remaining]);
  async function issue(e?: FormEvent) {
    e?.preventDefault();
    await task.run(async () => {
      const input = validated(requestOtpSchema, { email }, 'Escribe un correo electrónico válido.');
      await api.request('/auth/request-otp', requestOtpResponseSchema, { method: 'POST', body: input });
      setEmail(input.email); setStep('code'); setRemaining(60); setCode('');
      task.setSuccess('Solicitud enviada. Revisa tu código de acceso.');
    });
  }
  async function verify(e: FormEvent) {
    e.preventDefault();
    await task.run(async () => {
      const input = validated(verifyOtpSchema, { email, code }, 'Escribe los seis dígitos del código.');
      const result = await api.request('/auth/verify-otp', verifyOtpResponseSchema, { method: 'POST', body: input });
      navigate('explorar'); api.session.set(result.accessToken);
    });
  }
  return <div className="auth-layout"><section className="auth-story"><a className="brand-link" href="#/explorar"><Brand/></a>
    <div className="story-content"><span className="small-badge"><span className="dot"/>HUAUCHINANGO & XICOTEPEC</span><h1>Eso que buscas<br/> puede estar<br/> <em>muy cerca.</em></h1><p>Descubre artículos, encuentra servicios y conecta con las personas de tu comunidad.</p>
      <div className="neighborhood" aria-hidden="true"><span className="orbit orbit-one"/><span className="orbit orbit-two"/><div className="neighborhood-center"><Icon name="leaf" size={42}/></div><span className="floating-tag tag-one"><Icon name="bag"/>Un nuevo hogar</span><span className="floating-tag tag-two"><Icon name="pin"/>A la vuelta de ti</span><span className="floating-tag tag-three"><Icon name="chat"/>Una buena conversación</span></div>
    </div><div className="story-footer"><Icon name="pin" size={16}/>Hecho para conectar en Puebla.</div>
  </section><section className="auth-panel"><div className="auth-card"><span className="eyebrow">BIENVENIDO A TU COMUNIDAD</span><h2>{step === 'email' ? 'Lo cercano se siente diferente.' : 'Tu código, y ya estás dentro.'}</h2><p className="subtle">{step === 'email' ? 'Entra con tu correo. Sin contraseñas que recordar.' : <>Enviamos la solicitud a <strong>{email}</strong>. El código dura 10 minutos.</>}</p>
    <form onSubmit={step === 'email' ? issue : verify} aria-describedby="auth-feedback">
      {step === 'email' ? <label>Correo electrónico<input autoComplete="email" type="email" required maxLength={254} placeholder="tu@correo.com" value={email} onChange={e => setEmail(e.target.value)} disabled={task.busy}/></label>
        : <label>Código de 6 dígitos<input autoFocus className="otp-input" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" required maxLength={6} placeholder="000000" value={code} onChange={e => setCode(e.target.value)} disabled={task.busy}/></label>}
      <div id="auth-feedback"><Feedback error={task.error} success={task.success}/></div>
      <button className="button wide" disabled={task.busy}>{task.busy ? 'Un momento…' : step === 'email' ? 'Recibir código' : 'Entrar a MarketNear'}<Icon name="arrow"/></button>
    </form>
    {step === 'code' && <div className="auth-options"><button className="text-button" disabled={task.busy || remaining > 0} onClick={() => void issue()}>{remaining > 0 ? 'Reenviar en ' + remaining + ' s' : 'Reenviar código'}</button><button className="text-button" disabled={task.busy} onClick={() => { setStep('email'); setCode(''); task.setError(''); task.setSuccess(''); }}>Cambiar correo</button></div>}
    <div className="privacy-note"><Icon name="leaf"/><p>Tu zona, sin compartir tu ubicación exacta.<br/>Sin GPS. Tú eliges dónde conectar.</p></div>
  </div><p className="auth-location">Una comunidad. Muchas posibilidades.</p></section></div>;
}
