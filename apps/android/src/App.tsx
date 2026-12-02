import { useTheme } from './theme';
import * as SecureStore from 'expo-secure-store';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { meResponseSchema, zonesResponseSchema, type PublicInteraction, type PublicListing, type PublicUser } from '@marketnear/shared';
import { Api } from './api';
import { Login, Profile } from './Account';
import { Chats, Thread } from './Chats';
import { Editor, Explore, Listing } from './Listings';
import { confirmAction } from './Catalog';
import { useResource } from './hooks';
import { readStoredSession } from './session';
import { BrandMark, NavigationIcon } from './brand';
import { Settings } from './Settings';
import { Connection } from './Connection';
import { ThemeProvider, type Palette } from './theme';
import { Button, Loading, Notice, Screen} from './ui';

const key = 'marketnear.session.v1';
type Route = { page: 'feed' | 'mine' | 'chats' | 'profile' } | { page: 'listing'; id: string }
  | { page: 'edit'; listing?: PublicListing } | { page: 'thread'; interaction: PublicInteraction };
const start: Route = { page: 'feed' };

export default function App() { return <ThemeProvider><ThemedApp/></ThemeProvider>; }
function ThemedApp() {
  const { colors, styles, dark } = useTheme();
  return <SafeAreaProvider><SafeAreaView style={styles.root}>
    <StatusBar barStyle={dark ? "light-content" : "dark-content"} backgroundColor={colors.background}/>
    {<Connection>{(origin, configure) => origin ? <SessionRoot key={origin} origin={origin} configure={configure}/> : <Screen title="Conexión no configurada" subtitle="Esta versión necesita la dirección del servicio de MarketNear. Instala una versión configurada para tu entorno."/>}</Connection>}
  </SafeAreaView></SafeAreaProvider>;
}

function SessionRoot({ origin, configure }: { origin: string; configure?: () => void }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const current = useRef<string | null>(null);
  const io = useRef<Promise<void>>(Promise.resolve());
  const [token, setToken] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState('');
  const restore = useResource(useCallback(async () => {
    const raw = await SecureStore.getItemAsync(key);
    const saved = readStoredSession(raw, origin);
    if (raw && !saved) await SecureStore.deleteItemAsync(key);
    return { token: saved };
  }, []));
  useEffect(() => {
    if (!restore.data) return;
    current.current = restore.data.token; setToken(current.current);
  }, [restore.data]);

  const persist = useCallback((next: string | null) => {
    const action = io.current.catch(() => {}).then(() => next
      ? SecureStore.setItemAsync(key, JSON.stringify({ origin, token: next }))
      : SecureStore.deleteItemAsync(key));
    io.current = action;
    return action;
  }, []);
  const api = useMemo(() => new Api(origin, () => current.current, used => {
    if (current.current !== used) return;
    current.current = null; setToken(null);
    setSessionNotice('Tu sesión terminó. Inicia sesión de nuevo para continuar.');
    void persist(null).catch(() => {}); // El token ya fue rechazado por el servidor.
  }), [persist]);
  useEffect(() => { if (!settingsOpen) return; const handler = BackHandler.addEventListener('hardwareBackPress', () => { setSettingsOpen(false); return true; }); return () => handler.remove(); }, [settingsOpen]);
  if (settingsOpen) return <Settings back={() => setSettingsOpen(false)} configureServer={configure ? () => { setSettingsOpen(false); configure(); } : undefined}/>;
  if (restore.loading) return <Loading/>;
  if (restore.error) return <Screen title="No pudimos abrir la sesión"><Notice text={restore.error}/><Button title="Reintentar" onPress={restore.reload}/></Screen>;
  return token ? <SignedIn key={token} api={api} openSettings={() => setSettingsOpen(true)} logout={async () => {
    await persist(null); current.current = null; setToken(null);
  }}/> : <View style={{ flex: 1 }}><Login api={api} initialMessage={sessionNotice} onLogin={async next => {
    await persist(next); current.current = next; setSessionNotice(''); setToken(next);
  }}/><View style={{ paddingHorizontal: 20, paddingBottom: 12 }}><Button title="Ajustes y ayuda" secondary onPress={() => setSettingsOpen(true)}/></View></View>;
}

function SignedIn({ api, logout, openSettings }: { api: Api; logout: () => Promise<void>; openSettings: () => void }) {
  const { colors, styles } = useTheme();
  const shell = createShell(colors);
  const load = useResource(useCallback(async signal => {
    const [me, catalog] = await Promise.all([api.request('/me', meResponseSchema, { signal }), api.request('/zones', zonesResponseSchema, { signal })]);
    return { user: me.user, zones: catalog.zones };
  }, [api]));
  const [edited, setEdited] = useState<PublicUser>();
  const [stack, setStack] = useState<Route[]>([start]);
  const dirty = useRef(false), confirming = useRef(false);
  const onDirty = useCallback((value: boolean) => { dirty.current = value; }, []);
  const route = stack.at(-1) ?? start;
  const push = (next: Route) => setStack(rows => [...rows, next]);
  const back = useCallback(() => {
    if (confirming.current) return;
    const pop = () => setStack(rows => rows.length > 1 ? rows.slice(0, -1) : rows);
    if (!dirty.current) { pop(); return; }
    confirming.current = true;
    void confirmAction('¿Salir sin guardar?', 'Los cambios que aún no guardaste se perderán.', 'Salir').then(confirmed => { if (confirmed) pop(); }).finally(() => { confirming.current = false; });
  }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length <= 1) return false;
      back(); return true;
    });
    return () => sub.remove();
  }, [stack.length, back]);
  if (load.loading) return <Loading/>;
  if (!load.data) return <Screen title="No pudimos abrir MarketNear"><Notice text={load.error}/><Button title="Reintentar" onPress={load.reload}/><Button title="Cerrar sesión" secondary onPress={() => void logout().catch(load.reload)}/></Screen>;
  const { zones } = load.data;
  const user = edited ?? load.data.user;
  const complete = !!user.zoneId && !!user.name;
  let page;
  if (!complete || route.page === 'profile') page = <Profile api={api} user={user} zones={zones} logout={logout} saved={setEdited} openSettings={openSettings}/>;
  else if (route.page === 'feed' || route.page === 'mine') page = <Explore key={route.page} api={api} mine={route.page === 'mine'} open={id => push({ page: 'listing', id })} create={() => push({ page: 'edit' })}/>;
  else if (route.page === 'listing') page = <Listing key={route.id} api={api} id={route.id} user={user} removed={() => setStack([{ page: 'mine' }])} edit={listing => push({ page: 'edit', listing })} chat={interaction => push({ page: 'thread', interaction })}/>;
  else if (route.page === 'edit') page = <Editor api={api} zones={zones} user={user} listing={route.listing} onDirty={onDirty} saved={id => setStack([start, { page: 'listing', id }])}/>;
  else if (route.page === 'thread') page = <Thread key={route.interaction.id} api={api} user={user} interaction={route.interaction}/>;
  else page = <Chats api={api} open={interaction => push({ page: 'thread', interaction })}/>;
  return <View style={styles.root}>
    <View style={shell.top}>
      {stack.length > 1 && <Button title="Volver" secondary onPress={back}/>}
      <BrandMark size={40}/><View style={{ flex: 1, minWidth: 0 }}><Text accessibilityRole="header" numberOfLines={1} style={shell.brand}>MarketNear</Text><Text numberOfLines={1} style={{ color: colors.muted, fontSize: 11 }}>Tu comunidad, más cerca</Text></View>
    </View>
    <View style={{ flex: 1 }}>{page}</View>
    {complete && stack.length === 1 && <View accessibilityRole="tablist" style={shell.tabs}>
      {([{ page: 'feed', label: 'Explorar', icon: 'explore' }, { page: 'mine', label: 'Mis anuncios', icon: 'listings' }, { page: 'chats', label: 'Chats', icon: 'chat' }, { page: 'profile', label: 'Perfil', icon: 'profile' }] as const).map(tab =>
        <Pressable key={tab.page} accessibilityRole="tab" accessibilityState={{ selected: route.page === tab.page }}
          onPress={() => setStack([{ page: tab.page }])} style={[shell.tab, route.page === tab.page && { backgroundColor: colors.tonal }]}>
          <NavigationIcon name={tab.icon} selected={route.page === tab.page}/><Text style={shell.tabLabel}>{tab.label}</Text>
        </Pressable>)}
    </View>}
  </View>;
}

const createShell = (colors: Palette) => StyleSheet.create({
  top: { minHeight: 66, paddingHorizontal: 20, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line },
  brand: { fontSize: 21, fontWeight: '800', color: colors.blue },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, padding: 8, gap: 4, borderTopWidth: 1, borderTopColor: colors.line },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 20, minHeight: 68, paddingVertical: 6, gap: 2 },
  tabLabel: { fontSize: 11, fontWeight: '700', color: colors.blue, textAlign: 'center' },
});
