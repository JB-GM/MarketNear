import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { meResponseSchema, zonesResponseSchema, type PublicInteraction, type PublicListing, type PublicUser } from '@marketnear/shared';
import { Api } from './api';
import { Login, Profile } from './Account';
import { Chats, Thread } from './Chats';
import { Editor, Explore, Listing } from './Listings';
import { useResource } from './hooks';
import { Button, colors, Loading, Notice, Screen, styles } from './ui';

const origin = String(Constants.expoConfig?.extra?.apiOrigin ?? '');
const key = 'marketnear.session.v1';
type Route = { page: 'feed' | 'chats' | 'profile' } | { page: 'listing'; id: string }
  | { page: 'edit'; listing?: PublicListing } | { page: 'thread'; interaction: PublicInteraction };
const start: Route = { page: 'feed' };

export default function App() {
  return <SafeAreaProvider><SafeAreaView style={styles.root}>
    <StatusBar barStyle="dark-content"/>
    <SessionRoot/>
  </SafeAreaView></SafeAreaProvider>;
}

function SessionRoot() {
  const current = useRef<string | null>(null);
  const io = useRef<Promise<void>>(Promise.resolve());
  const [token, setToken] = useState<string | null>(null);
  const restore = useResource(useCallback(async () => {
    const saved: unknown = JSON.parse(await SecureStore.getItemAsync(key) ?? 'null');
    if (saved && typeof saved === 'object' && 'origin' in saved && saved.origin === origin &&
      'token' in saved && typeof saved.token === 'string') return { token: saved.token };
    return { token: null };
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
    void persist(null).catch(() => {}); // El token ya fue rechazado por el servidor.
  }), [persist]);
  if (restore.loading) return <Loading/>;
  if (restore.error) return <Screen title="No pudimos abrir la sesión"><Notice text={restore.error}/><Button title="Reintentar" onPress={restore.reload}/></Screen>;
  return token ? <SignedIn key={token} api={api} logout={async () => {
    await persist(null); current.current = null; setToken(null);
  }}/> : <Login api={api} onLogin={async next => {
    await persist(next); current.current = next; setToken(next);
  }}/>;
}

function SignedIn({ api, logout }: { api: Api; logout: () => Promise<void> }) {
  const load = useResource(useCallback(async signal => {
    const [me, catalog] = await Promise.all([api.request('/me', meResponseSchema, { signal }), api.request('/zones', zonesResponseSchema, { signal })]);
    return { user: me.user, zones: catalog.zones };
  }, [api]));
  const [edited, setEdited] = useState<PublicUser>();
  const [stack, setStack] = useState<Route[]>([start]);
  const route = stack.at(-1) ?? start;
  const push = (next: Route) => setStack(rows => [...rows, next]);
  const back = useCallback(() => setStack(rows => rows.length > 1 ? rows.slice(0, -1) : rows), []);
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
  if (!complete || route.page === 'profile') page = <Profile api={api} user={user} zones={zones} logout={logout} saved={setEdited}/>;
  else if (route.page === 'feed') page = <Explore api={api} open={id => push({ page: 'listing', id })} create={() => push({ page: 'edit' })}/>;
  else if (route.page === 'listing') page = <Listing key={route.id} api={api} id={route.id} user={user} edit={listing => push({ page: 'edit', listing })} chat={interaction => push({ page: 'thread', interaction })}/>;
  else if (route.page === 'edit') page = <Editor api={api} zones={zones} user={user} listing={route.listing} saved={id => setStack([start, { page: 'listing', id }])}/>;
  else if (route.page === 'thread') page = <Thread key={route.interaction.id} api={api} user={user} interaction={route.interaction}/>;
  else page = <Chats api={api} open={interaction => push({ page: 'thread', interaction })}/>;
  return <View style={styles.root}>
    <View style={shell.top}>
      {stack.length > 1 && <Button title="Volver" secondary onPress={back}/>}
      <Text accessibilityRole="header" style={shell.brand}>MarketNear</Text>
    </View>
    <View style={{ flex: 1 }}>{page}</View>
    {complete && stack.length === 1 && <View accessibilityRole="tablist" style={shell.tabs}>
      {([{ page: 'feed', label: 'Explorar' }, { page: 'chats', label: 'Chats' }, { page: 'profile', label: 'Perfil' }] as const).map(tab =>
        <Pressable key={tab.page} accessibilityRole="tab" accessibilityState={{ selected: route.page === tab.page }}
          onPress={() => setStack([{ page: tab.page }])} style={[shell.tab, route.page === tab.page && { backgroundColor: colors.tonal }]}>
          <Text style={shell.tabLabel}>{tab.label}</Text>
        </Pressable>)}
    </View>}
  </View>;
}

const shell = StyleSheet.create({
  top: { minHeight: 56, paddingHorizontal: 14, paddingVertical: 5, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface },
  brand: { fontSize: 21, fontWeight: '800', color: colors.blue },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, padding: 8, gap: 6 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 24, minHeight: 48 },
  tabLabel: { fontWeight: '700', color: colors.blue },
});
