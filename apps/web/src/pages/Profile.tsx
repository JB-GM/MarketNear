import { useState, type FormEvent } from 'react';
import { profileSchema, meResponseSchema } from '@marketnear/shared';
import { useMarket, useTask, validated } from '../context.js';
import { navigate } from '../lib/routes.js';
import { Feedback, Icon, PageHeading } from '../components.js';
export function Profile() {
  const { api, user, zones, setUser } = useMarket();
  const [name, setName] = useState(user.name ?? ''), [zoneId, setZoneId] = useState(user.zoneId ?? '');
  const task = useTask(); const initial = !user.name || !user.zoneId;
  async function submit(e: FormEvent) {
    e.preventDefault();
    await task.run(async () => {
      const body = validated(profileSchema, { name, zoneId }, 'Usa un nombre de 2 a 80 caracteres y elige una zona.');
      const response = await api.request('/me', meResponseSchema, { method: 'PATCH', body });
      setUser(response.user); task.setSuccess('Tu perfil está actualizado.'); if (initial) navigate('explorar');
    });
  }
  return <><PageHeading eyebrow={initial ? 'UN POCO SOBRE TI' : 'TU ESPACIO'} title={initial ? 'Primero, hagamos comunidad' : 'Mi perfil'}>Un nombre y una zona. Eso es todo para empezar.</PageHeading>
    <div className="profile-layout"><form className="panel form-panel" onSubmit={submit} aria-describedby="profile-feedback"><div className="profile-intro"><span className="avatar large">{(name || user.email).slice(0, 1).toUpperCase()}</span><div><h2>Así te verá tu comunidad</h2><p className="subtle">Tu correo solo lo ves tú.</p></div></div>
      <label>Nombre<input required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={e => setName(e.target.value)} disabled={task.busy}/></label>
      <label>Correo electrónico<input value={user.email} readOnly type="email"/><small>No se puede cambiar desde el perfil.</small></label>
      <label>Tu zona<select required value={zoneId} onChange={e => setZoneId(e.target.value)} disabled={task.busy}><option value="">Elige tu zona</option>{zones.map(zone => <option key={zone.id} value={zone.id}>{zone.name} · {zone.municipality}</option>)}</select></label>
      <div id="profile-feedback"><Feedback error={task.error} success={task.success}/></div>
      <div className="actions profile-actions"><button className="button" type="submit" disabled={task.busy}>{task.busy ? 'Guardando…' : initial ? 'Guardar y explorar' : 'Guardar cambios'}<Icon name="arrow"/></button></div>
      <div className="account-actions"><a className="text-button" href="#/ajustes"><Icon name="sliders" size={18}/>Ajustes, planes y ayuda</a>
        {!initial && <a className="text-button" href={'#/resenas/' + user.id}><Icon name="star" size={18}/>Ver mis reseñas</a>}
        <button type="button" className="text-button profile-logout" onClick={() => api.session.clear()}><Icon name="exit" size={18}/>Salir de mi cuenta</button>
      </div>
    </form><aside className="info-panel"><Icon name="pin" size={32}/><h2>Cerca, sin revelar de más.</h2><p>Usamos zonas para mostrar distancias aproximadas. Nunca pedimos GPS ni mostramos la ubicación de tu perfil a otras personas.</p><p>La zona que elijas al publicar sí aparece en esa publicación.</p></aside></div></>;
}
