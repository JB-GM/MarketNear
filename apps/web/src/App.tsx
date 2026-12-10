import { ThemeProvider } from './theme.js';
import { Settings } from './pages/Settings.js';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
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
import { Legal } from './pages/Legal.js';

export function App({ session: provided, client }: { session?: SessionStore | undefined; client?: ApiClient | undefined }) {
  return <ThemeProvider><AppSession session={provided} client={client}/></ThemeProvider>;
}
function AppSession({ session: provided, client }: { session?: SessionStore | undefined; client?: ApiClient | undefined }) {
  const [showSettings, setShowSettings] = useState(false);
  const [session] = useState(() => provided ?? new SessionStore());
  const api = useMemo(() => client ?? new ApiClient(session), [client, session]);
  const token = useSyncExternalStore(session.subscribe, session.snapshot);
  const [publicHash, setPublicHash] = useState(window.location.hash);
  useEffect(() => { const change = () => setPublicHash(window.location.hash); window.addEventListener('hashchange', change); return () => window.removeEventListener('hashchange', change); }, []);
  const publicRoute = parseRoute(publicHash).name;
  if (!token && (publicRoute === 'privacy' || publicRoute === 'terms')) return <main className="public-settings"><Legal doc={publicRoute} back={() => { window.location.hash = showSettings ? '/ajustes' : ''; }}/></main>;
  if (showSettings) return <main className="public-settings"><Settings back={() => setShowSettings(false)}/></main>;
  return token ? <Authenticated key={token} api={api} token={token}/> : <><Auth api={api}/><button className="public-settings-link" onClick={() => setShowSettings(true)}>Ajustes y ayuda</button></>;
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
  const params = new URLSearchParams(hash.split('?')[1] ?? '');
  const [search, setSearch] = useState(params.get('q') ?? '');
  useEffect(() => { setSearch(new URLSearchParams(hash.split('?')[1] ?? '').get('q') ?? ''); }, [hash]);
  const main = useRef<HTMLElement>(null);
  useEffect(() => { const change = () => setHash(window.location.hash); window.addEventListener('hashchange', change); return () => window.removeEventListener('hashchange', change); }, []);
  useEffect(() => { main.current?.focus(); window.scrollTo?.({ top: 0 }); }, [hash]);
  const complete = Boolean(user.name && user.zoneId);
  const route: Route = complete || ['settings', 'privacy', 'terms'].includes(parseRoute(hash).name) ? parseRoute(hash) : { name: 'profile' };
  const nav = [
    { href: 'explorar', name: 'feed', label: 'Explorar', icon: 'grid' as const },
    { href: 'mis-publicaciones', name: 'mine', label: 'Mis publicaciones', icon: 'bag' as const },
    { href: 'chats', name: 'chats', label: 'Mis chats', icon: 'chat' as const },
    { href: 'perfil', name: 'profile', label: 'Mi perfil', icon: 'user' as const },
  ];
  const active = route.name === 'chat' ? 'chats' : route.name === 'edit' || route.name === 'create' ? 'mine' : route.name === 'listing' ? 'feed' : route.name;
  let page;
  switch (route.name) {
    case 'settings': page = <Settings/>; break;
    case 'privacy': page = <Legal doc="privacy"/>; break;
    case 'terms': page = <Legal doc="terms"/>; break;
    case 'profile': page = <Profile/>; break;
    case 'feed': page = <Feed initialSearch={params.get('q') ?? ''} initialCategory={params.get('category') ?? ''}/>; break;
    case 'mine': page = <Feed mine/>; break;
    case 'listing': page = <Listing id={route.id}/>; break;
    case 'create': page = <ListingForm/>; break;
    case 'edit': page = <ListingForm id={route.id}/>; break;
    case 'chats': page = <Chats/>; break;
    case 'chat': page = <Chat id={route.id}/>; break;
    case 'reviews': page = <Reviews id={route.id}/>; break;
    default: page = <Empty title="Este lugar no existe" action={<a className="button" href="#/explorar">Volver a explorar</a>}>El enlace no corresponde a una página de MarketNear.</Empty>;
  }
  function searchMarket(event: FormEvent) {
    event.preventDefault();
    const query = new URLSearchParams();
    if (search.trim()) query.set('q', search.trim());
    window.location.hash = '/explorar' + (query.size ? '?' + query.toString() : '');
  }
  return <div className="app-shell">
    <a className="skip-link" href="#contenido" onClick={e => { e.preventDefault(); main.current?.focus(); }}>Saltar al contenido</a>
    <aside className="sidebar">
      <a href="#/explorar" className="brand-link" aria-label="MarketNear, inicio"><Brand/></a>
      <a className="sidebar-account" href="#/perfil"><span className="avatar">{(user.name ?? user.email).slice(0, 1).toUpperCase()}</span><span><strong>{user.name ?? 'Tu cuenta'}</strong><small>Mi espacio en MarketNear</small></span></a>
      <nav aria-label="Navegación principal">{nav.filter(item => complete || item.name === 'profile').map(item =>
        <a key={item.href} href={'#/' + item.href} className={active === item.name ? 'nav-link active' : 'nav-link'} aria-current={active === item.name ? 'page' : undefined}><Icon name={item.icon}/><span>{item.label}</span></a>)}</nav>
      {complete && <><a href="#/publicar" className="button publish-nav"><Icon name="plus"/>Publicar algo</a><div className="sidebar-categories"><p className="nav-caption">EXPLORA POR CATEGORÍA</p>{['hogar', 'tecnologia', 'ropa', 'vehiculos', 'servicios'].map((category, index) => <a key={category} href={'#/explorar?category=' + category}><Icon name={(['home', 'monitor', 'shirt', 'car', 'tools'] as const)[index]!}/>{['Hogar', 'Tecnología', 'Ropa', 'Vehículos', 'Servicios'][index]}<Icon name="arrow" size={14}/></a>)}</div></>}
      <div className="sidebar-bottom"><a className="nav-link" href="#/ajustes"><Icon name="sliders"/>Ajustes y ayuda</a><div className="local-note"><Icon name="leaf"/><p>Lo mejor de cerca.<br/><strong>Hecho en comunidad.</strong></p></div><button className="logout" onClick={logout} aria-label="Cerrar sesión"><Icon name="exit"/>Cerrar sesión</button><small>Huauchinango · Xicotepec</small></div>
    </aside>
    <div className="workspace">
      <header className="topbar"><a href="#/explorar" className="mobile-brand" aria-label="MarketNear, inicio"><Brand/></a>{complete && <form className="global-search" role="search" onSubmit={searchMarket}><Icon name="search"/><label className="sr-only" htmlFor="market-search">Buscar en MarketNear</label><input id="market-search" type="search" placeholder="Buscar productos, servicios y más…" maxLength={80} value={search} onChange={event => setSearch(event.target.value)}/><button type="submit" aria-label="Buscar en todo el mercado"><Icon name="arrow"/></button></form>}<div className="topbar-user"><a className="settings-shortcut" href="#/ajustes" aria-label="Ajustes y ayuda"><Icon name="sliders"/></a><a className="zone-pill" href="#/perfil"><Icon name="pin" size={16}/><span>{zones.find(zone => zone.id === user.zoneId)?.name ?? 'Elige tu zona'}</span></a>{complete && <a className="header-messages" href="#/chats" aria-label="Abrir mis chats"><Icon name="chat"/></a>}<a className="avatar" href="#/perfil" aria-label="Mi perfil">{(user.name ?? user.email).slice(0, 1).toUpperCase()}</a></div></header>
      <main ref={main} id="contenido" tabIndex={-1} key={hash + ':' + complete}>{page}</main>
      <footer className="site-footer"><span>MarketNear</span><span>Conecta cerca. Comparte mejor.</span><span className="footer-legal"><a href="#/privacidad">Privacidad</a><a href="#/terminos">Términos</a><span>Puebla, México</span></span></footer>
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
