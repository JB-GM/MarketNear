import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { meResponseSchema, zonesResponseSchema, type PublicUser, type PublicZone } from '@marketnear/shared';
import { SessionStore } from './lib/session.js';
import { ApiClient } from './lib/api.js';
import { parseRoute, type Route } from './lib/routes.js';
import { MarketContext, useLoad } from './context.js';
import { Brand, Empty, Icon, Loading, LoadError } from './components.js';
import { Auth } from './pages/Auth.js';
import { Profile } from './pages/Profile.js';
import { Feed } from './pages/Feed.js';
import { Listing } from './pages/Listing.js';
import { ListingForm } from './pages/ListingForm.js';
import { Chats, Chat } from './pages/Chats.js';
import { Reviews } from './pages/Reviews.js';

export function App({ session: provided, client }: { session?: SessionStore; client?: ApiClient }) {
  const [session] = useState(() => provided ?? new SessionStore());
  const api = useMemo(() => client ?? new ApiClient(session), [client, session]);
  const token = useSyncExternalStore(session.subscribe, session.snapshot);
  return token ? <Authenticated key={token} api={api} token={token}/> : <Auth api={api}/>;
}
function Authenticated({ api, token }: { api: ApiClient; token: string }) {
  const state = useLoad(async signal => {
    const [me, catalog] = await Promise.all([
      api.request('/me', meResponseSchema, { signal }), api.request('/zones', zonesResponseSchema, { signal }),
    ]);
    return { user: me.user, zones: catalog.zones };
  }, [api, token]);
  const [user, setUser] = useState<PublicUser | null>(null);
  useEffect(() => { if (state.data) setUser(state.data.user); }, [state.data]);
  if (state.error) return <div className="boot"><Brand/><LoadError error={state.error} retry={state.reload}/><button className="text-button" onClick={() => api.session.clear()}>Cerrar sesión</button></div>;
  if (!user || !state.data) return <div className="boot"><Brand/><Loading label="Preparando tu comunidad…"/></div>;
  return <MarketContext.Provider value={{ api, user, setUser, zones: state.data.zones }}><Shell user={user} zones={state.data.zones} logout={() => api.session.clear()}/></MarketContext.Provider>;
}
function Shell({ user, zones, logout }: { user: PublicUser; zones: PublicZone[]; logout: () => void }) {
  const [hash, setHash] = useState(window.location.hash);
  const main = useRef<HTMLElement>(null);
  useEffect(() => { const change = () => setHash(window.location.hash); window.addEventListener('hashchange', change); return () => window.removeEventListener('hashchange', change); }, []);
  useEffect(() => { main.current?.focus(); window.scrollTo?.({ top: 0 }); }, [hash]);
  const complete = Boolean(user.name && user.zoneId);
  const route: Route = complete ? parseRoute(hash) : { name: 'profile' };
  const nav = [
    { href: 'explorar', name: 'feed', label: 'Explorar', icon: 'grid' as const },
    { href: 'mis-publicaciones', name: 'mine', label: 'Mis publicaciones', icon: 'bag' as const },
    { href: 'chats', name: 'chats', label: 'Mis chats', icon: 'chat' as const },
    { href: 'perfil', name: 'profile', label: 'Mi perfil', icon: 'user' as const },
  ];
  const active = route.name === 'chat' ? 'chats' : route.name === 'edit' || route.name === 'create' ? 'mine' : route.name === 'listing' ? 'feed' : route.name;
  let page;
  switch (route.name) {
    case 'profile': page = <Profile/>; break;
    case 'feed': page = <Feed/>; break;
    case 'mine': page = <Feed mine/>; break;
    case 'listing': page = <Listing id={route.id}/>; break;
    case 'create': page = <ListingForm/>; break;
    case 'edit': page = <ListingForm id={route.id}/>; break;
    case 'chats': page = <Chats/>; break;
    case 'chat': page = <Chat id={route.id}/>; break;
    case 'reviews': page = <Reviews id={route.id}/>; break;
    default: page = <Empty title="Este lugar no existe" action={<a className="button" href="#/explorar">Volver a explorar</a>}>El enlace no corresponde a una página de MarketNear.</Empty>;
  }
  return <div className="app-shell">
    <a className="skip-link" href="#contenido" onClick={e => { e.preventDefault(); main.current?.focus(); }}>Saltar al contenido</a>
    <aside className="sidebar">
      <a href="#/explorar" className="brand-link" aria-label="MarketNear, inicio"><Brand/></a>
      <p className="nav-caption">TU COMUNIDAD</p>
      <nav aria-label="Navegación principal">{nav.filter(item => complete || item.name === 'profile').map(item =>
        <a key={item.href} href={'#/' + item.href} className={active === item.name ? 'nav-link active' : 'nav-link'} aria-current={active === item.name ? 'page' : undefined}><Icon name={item.icon}/><span>{item.label}</span></a>)}</nav>
      {complete && !['feed', 'mine', 'create', 'edit'].includes(route.name) && <a href="#/publicar" className="button publish-nav"><Icon name="plus"/>Publicar algo</a>}
      <div className="sidebar-bottom"><div className="local-note"><Icon name="leaf"/><p>Lo mejor de cerca.<br/><strong>Hecho en comunidad.</strong></p></div><button className="logout" onClick={logout} aria-label="Cerrar sesión"><Icon name="exit"/>Cerrar sesión</button><small>Huauchinango · Xicotepec</small></div>
    </aside>
    <div className="workspace">
      <header className="topbar"><div className="mobile-brand"><Brand/></div><span className="topbar-label">COSAS BUENAS PASAN CERCA</span><div className="topbar-user"><span className="zone-pill"><Icon name="pin" size={16}/>{zones.find(zone => zone.id === user.zoneId)?.name ?? 'Elige tu zona'}</span><a className="avatar" href="#/perfil" aria-label="Mi perfil">{(user.name ?? user.email).slice(0, 1).toUpperCase()}</a></div></header>
      <main ref={main} id="contenido" tabIndex={-1} key={hash + ':' + complete}>{page}</main>
      <footer className="site-footer"><span>MarketNear</span><span>Conecta cerca. Comparte mejor.</span><span>Puebla, México</span></footer>
    </div>
    {complete && <nav className="mobile-nav" aria-label="Navegación móvil">
      {[nav[0]!, { ...nav[1]!, label: 'Mis anuncios' }, { href: 'publicar', name: 'create', label: 'Publicar', icon: 'plus' as const }, nav[2]!, { ...nav[3]!, label: 'Perfil' }].map(item => (
        <a key={item.href} href={'#/' + item.href} aria-current={(route.name === 'create' ? 'create' : active) === item.name ? 'page' : undefined}>
          <span className="mobile-nav-icon"><Icon name={item.icon}/></span><span>{item.label}</span>
        </a>
      ))}
    </nav>}
  </div>;
}
