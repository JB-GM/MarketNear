import { useTheme } from './theme';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Image, Modal, Pressable, Text, View } from 'react-native';
import { z } from 'zod';
import { CATEGORIES, DISTANCE_BUCKETS, REPORT_REASONS, listingFeedResponseSchema, listingResponseSchema,
  interactionResponseSchema, reportResponseSchema, type PublicListing, type PublicUser, type PublicInteraction } from '@marketnear/shared';
import type { Api } from './api';
import { useResource, useTask } from './hooks';
import { Button, Choice, EmptyState, Field, Loading, Notice, Screen} from './ui';
import { emptyFilters, feedPath, type CatalogFilters } from './catalog-query';
import { SellerReviews } from './Reviews';

const labels = ['Hogar', 'Tecnología', 'Ropa', 'Vehículos', 'Alimentos', 'Servicios', 'Otros'];
const categoryLabel = (value: string) => labels[CATEGORIES.findIndex(category => category === value)] ?? value;
const money = (price: number | null) => price === null ? 'A convenir' : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(price);
export function confirmAction(title: string, text: string, action: string): Promise<boolean> {
  return new Promise(resolve => Alert.alert(title, text, [{ text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
    { text: action, style: 'destructive', onPress: () => resolve(true) }], { cancelable: true, onDismiss: () => resolve(false) }));
}
export function Explore({ api, open, create, mine = false }: { api: Api; open: (id: string) => void; create: () => void; mine?: boolean }) {
  const { colors, styles } = useTheme();
  const [search, setSearch] = useState(''), [query, setQuery] = useState('');
  const [filters, setFilters] = useState<CatalogFilters>(emptyFilters), [draft, setDraft] = useState<CatalogFilters>(emptyFilters);
  const [showFilters, setShowFilters] = useState(false);
  const path = feedPath(query, mine, filters);
  const count = Object.values(filters).filter(Boolean).length;
  const filter = (key: keyof CatalogFilters) => (value: string) => setDraft(current => ({ ...current, [key]: value }));
  return <View style={styles.root}>
    <View style={{ padding: 20, paddingBottom: 12, gap: 12 }}>
      <View style={{ backgroundColor: '#184b92', borderRadius: 26, padding: 22, gap: 10 }}><Text style={[styles.badge, { backgroundColor: '#d5f5e8', color: '#155440' }]}>TU MERCADO LOCAL</Text><Text accessibilityRole="header" style={[styles.title, { color: '#ffffff', fontSize: 30 }]}>{mine ? 'Tus publicaciones' : 'Cerca de ti'}</Text>
      <Text style={[styles.sub, { color: '#e1eeff' }]}>{mine ? 'Administra lo que compartes con tu comunidad.' : 'Descubre algo especial. Comparte una nueva oportunidad.'}</Text></View>
      <Field label="Buscar publicaciones" placeholder="¿Qué estás buscando?" value={search} onChangeText={setSearch} maxLength={80} returnKeyType="search" onSubmitEditing={() => setQuery(search.trim())}/>
      <View style={styles.row}><Button title="Buscar" onPress={() => setQuery(search.trim())}/><Button title={count ? 'Filtros · ' + count : 'Filtros'} secondary onPress={() => { setDraft(filters); setShowFilters(true); }}/><Button title="Publicar" secondary onPress={create}/></View>
      {!!query && <Pressable accessibilityRole="button" onPress={() => { setSearch(''); setQuery(''); }} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: colors.blue }}>Borrar búsqueda: {query}</Text></Pressable>}
    </View>
    <FeedPage key={path} api={api} path={path} mine={mine} open={open} create={create}/>
    <Modal visible={showFilters} animationType="slide" onRequestClose={() => setShowFilters(false)}>
      <Screen title="Encuentra lo que buscas" subtitle="Ajusta los filtros y aplícalos cuando termines.">
        <Choice label="Tipo" value={draft.type} onChange={filter('type')} choices={[{ value: '', label: 'Todos' }, { value: 'articulo', label: 'Artículos' }, { value: 'servicio', label: 'Servicios' }]}/>
        <Choice label="Categoría" value={draft.category} onChange={filter('category')} choices={[{ value: '', label: 'Todas' }, ...CATEGORIES.map(value => ({ value, label: categoryLabel(value) }))]}/>
        <Choice label="Distancia aproximada" value={draft.distance} onChange={filter('distance')} choices={[{ value: '', label: 'Cualquiera' }, ...DISTANCE_BUCKETS.map(value => ({ value, label: value }))]}/>
        {mine && <Choice label="Estado" value={draft.status} onChange={filter('status')} choices={[{ value: '', label: 'Todos' }, { value: 'activa', label: 'Activos' }, { value: 'cerrada', label: 'Cerrados' }]}/>}
        <Button title="Aplicar filtros" onPress={() => { setFilters(draft); setShowFilters(false); }}/>
        <Button title="Restablecer filtros" secondary onPress={() => setDraft(emptyFilters)}/><Button title="Cancelar" secondary onPress={() => setShowFilters(false)}/>
      </Screen>
    </Modal>
  </View>;
}
function FeedPage({ api, path, mine, open, create }: { api: Api; path: string; mine: boolean; open: (id: string) => void; create: () => void }) {
  const { colors, styles } = useTheme();
  const load = useResource(useCallback(signal => api.request(path, listingFeedResponseSchema, { signal }), [api, path]));
  const [items, setItems] = useState<PublicListing[]>([]), [cursor, setCursor] = useState<string | null>(null);
  const generation = useRef(0); const more = useTask();
  useEffect(() => { if (load.data) { setItems(load.data.items); setCursor(load.data.nextCursor); } }, [load.data]);
  useEffect(() => () => { generation.current++; }, []);
  const refresh = () => { generation.current++; load.reload(); };
  if (load.loading) return <Loading/>;
  if (!load.data) return <View style={styles.content}><Notice text={load.error}/><Button title="Reintentar" onPress={refresh}/></View>;
  return <FlatList data={items} keyExtractor={item => item.id} contentContainerStyle={[styles.content, { paddingTop: 4 }]} keyboardDismissMode="on-drag"
    refreshing={load.refreshing} onRefresh={refresh}
    ListHeaderComponent={<Notice text={load.error}/>}
    ListEmptyComponent={<EmptyState title={mine ? 'Tu próximo anuncio empieza aquí' : 'Todavía no hay resultados'} text={mine ? 'Publica un artículo o servicio para que otras personas puedan encontrarte.' : 'Prueba otra búsqueda o amplía los filtros para ver más opciones.'}>{mine && <Button title="Crear publicación" onPress={create}/>}</EmptyState>}
    ListFooterComponent={<View style={{ gap: 8, paddingBottom: 12 }}><Notice text={more.error}/>{cursor && <Button title={more.busy ? 'Cargando…' : 'Ver más publicaciones'} secondary disabled={more.busy || load.refreshing} onPress={() => void more.run(async () => {
      const current = generation.current;
      const page = await api.request(path + '&cursor=' + encodeURIComponent(cursor), listingFeedResponseSchema);
      if (current !== generation.current) return;
      setItems(prev => [...new Map([...prev, ...page.items].map(row => [row.id, row])).values()]); setCursor(page.nextCursor);
    })}/>}</View>}
    renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={item.title + ', ' + money(item.price) + ', ' + item.zoneName} onPress={() => open(item.id)} style={({ pressed }) => [styles.card, { padding: 0, overflow: 'hidden', opacity: pressed ? .78 : 1 }]}>
      {item.images[0] ? <Image accessibilityLabel={'Foto de ' + item.title} source={{ uri: api.origin + item.images[0] }} style={[styles.image, { borderRadius: 0 }]} resizeMode="cover"/>
        : <View style={{ height: 130, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.tonal }}><Text style={{ color: colors.blue, fontSize: 18, fontWeight: '600' }}>{item.type === 'servicio' ? 'Servicios de tu comunidad' : 'Una nueva oportunidad'}</Text></View>}
      <View style={{ padding: 18, gap: 8 }}><View style={styles.row}><Text style={styles.badge}>{categoryLabel(item.category)}</Text>{item.status === 'cerrada' && <Text style={styles.sub}>Cerrado</Text>}</View>
        <Text style={[styles.label, { fontSize: 19 }]}>{item.title}</Text><Text style={[styles.title, { fontSize: 23, color: colors.blue }]}>{money(item.price)}</Text>
        <Text style={[styles.sub, { fontSize: 13 }]}>{item.zoneName} · {item.distanceBucket}</Text></View>
    </Pressable>}/>;
}
export function Listing({ api, id, user, edit, chat, removed }: { api: Api; id: string; user: PublicUser; edit: (row: PublicListing) => void; chat: (row: PublicInteraction) => void; removed: () => void }) {
  const { colors, styles } = useTheme();
  const load = useResource(useCallback(signal => api.request('/listings/' + id, listingResponseSchema, { signal }), [api, id]));
  const task = useTask(), [reviews, setReviews] = useState(false), [report, setReport] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]), [message, setMessage] = useState('');
  if (load.loading) return <Loading/>;
  if (!load.data) return <Screen title="Publicación no disponible"><Notice text={load.error}/><Button title="Reintentar" onPress={load.reload}/></Screen>;
  const listing = load.data.listing, own = listing.sellerId === user.id;
  return <Screen title={listing.title} subtitle={listing.zoneName + ' · ' + listing.distanceBucket}>
    <Notice text={load.error}/><Text style={styles.badge}>{listing.status === 'activa' ? 'Disponible' : 'Publicación cerrada'}</Text>
    {listing.images.map((path, index) => <Image key={path} accessibilityLabel={'Foto ' + (index + 1) + ' de ' + listing.title} source={{ uri: api.origin + path }} style={[styles.image, { height: 260 }]} resizeMode="contain"/>)}
    <View style={styles.card}><Text style={[styles.title, { color: colors.blue }]}>{money(listing.price)}</Text><Text style={styles.sub}>{listing.description}</Text><Text style={styles.label}>Publicado por {listing.sellerName}</Text>
      <Notice text={task.error}/><Notice text={message} success/>
      {own ? <><Button title="Editar publicación" disabled={task.busy} onPress={() => edit(listing)}/>
        <Button title={listing.status === 'activa' ? 'Cerrar publicación' : 'Volver a publicar'} secondary disabled={task.busy} onPress={() => void task.run(async () => {
          if (!await confirmAction('Cambiar disponibilidad', listing.status === 'activa' ? 'Dejarás de recibir nuevos contactos para este anuncio.' : 'Tu anuncio volverá a estar disponible.', 'Confirmar')) return;
          await api.request('/listings/' + id, listingResponseSchema, { method: 'PATCH', json: { status: listing.status === 'activa' ? 'cerrada' : 'activa' } }); load.reload();
        })}/>
        <Button title="Retirar publicación" secondary disabled={task.busy} onPress={() => void task.run(async () => {
          if (!await confirmAction('Retirar publicación', 'El anuncio dejará de mostrarse y se retirarán sus fotos. Tus conversaciones se conservan.', 'Retirar')) return;
          await api.request('/listings/' + id, z.undefined(), { method: 'DELETE' }); removed();
        })}/></> : <Button title={listing.status === 'activa' ? 'Contactar al vendedor' : 'Publicación cerrada'} disabled={task.busy || listing.status !== 'activa'} onPress={() => void task.run(async () => {
          chat((await api.request('/listings/' + id + '/interactions', interactionResponseSchema, { method: 'POST' })).interaction);
        })}/>}
      <Button title={reviews ? 'Ocultar reseñas' : 'Ver reseñas del vendedor'} secondary onPress={() => setReviews(value => !value)}/>
    </View>
    {reviews && <SellerReviews api={api} userId={listing.sellerId}/>}
    {!own && <View style={styles.card}><Button title={report ? 'Cancelar reporte' : 'Reportar publicación'} secondary disabled={task.busy} onPress={() => setReport(value => !value)}/>
      {report && <><Choice label="Motivo" value={reason} onChange={setReason} disabled={task.busy} choices={REPORT_REASONS.map((value, index) => ({ value, label: ['Spam', 'Posible fraude', 'Contenido inapropiado', 'Otro'][index]! }))}/>
        <Text style={styles.sub}>El reporte es privado y no se comparte con el vendedor.</Text><Button title="Enviar reporte" disabled={task.busy} onPress={() => void task.run(async () => {
          const result = await api.request('/listings/' + id + '/reports', reportResponseSchema, { method: 'POST', json: { reason } }); setMessage(result.message); setReport(false);
        })}/></>}
    </View>}
  </Screen>;
}
