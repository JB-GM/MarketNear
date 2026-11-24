import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Image, Pressable, Text, View } from 'react-native';
import {
  CATEGORIES, MAX_IMAGE_BYTES, MAX_LISTING_IMAGES, createListingSchema, updateListingSchema,
  listingFeedResponseSchema, listingResponseSchema, interactionResponseSchema,
  type PublicListing, type PublicUser, type PublicZone, type PublicInteraction,
} from '@marketnear/shared';
import { type Api, validated } from './api';
import { useResource, useTask } from './hooks';
import { Button, Choice, colors, Field, Loading, Notice, Screen, styles } from './ui';

const categories = [
  'Hogar', 'Tecnología', 'Ropa', 'Vehículos', 'Alimentos', 'Servicios', 'Otros',
];
const categoryLabel = (value: string) => categories[CATEGORIES.findIndex(category => category === value)] ?? value;
const money = (price: number | null) => price === null ? 'A convenir' : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(price);
const types = [{ value: 'articulo', label: 'Artículo' }, { value: 'servicio', label: 'Servicio' }];

export function Explore({ api, open, create }: { api: Api; open: (id: string) => void; create: () => void }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  return <View style={styles.root}>
    <View style={{ padding: 16, gap: 9 }}>
      <Text accessibilityRole="header" style={styles.title}>Explora cerca de ti</Text>
      <Field label="Buscar publicaciones" value={search} onChangeText={setSearch} maxLength={80} returnKeyType="search" onSubmitEditing={() => setQuery(search.trim())}/>
      <View style={styles.row}><Button title="Buscar" secondary onPress={() => setQuery(search.trim())}/><Button title="+ Publicar" onPress={create}/></View>
    </View>
    <FeedPage key={query} api={api} query={query} open={open}/>
  </View>;
}

function FeedPage({ api, query, open }: { api: Api; query: string; open: (id: string) => void }) {
  const path = '/listings?limit=15' + (query ? '&q=' + encodeURIComponent(query) : '');
  const load = useResource(useCallback(signal => api.request(path, listingFeedResponseSchema, { signal }), [api, path]));
  const [items, setItems] = useState<PublicListing[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const more = useTask();
  useEffect(() => { if (load.data) { setItems(load.data.items); setCursor(load.data.nextCursor); } }, [load.data]);
  if (load.loading) return <Loading/>;
  if (load.error) return <View style={styles.content}><Notice text={load.error}/><Button title="Reintentar" onPress={load.reload}/></View>;
  return <FlatList data={items} keyExtractor={item => item.id} contentContainerStyle={styles.content}
    refreshing={load.loading} onRefresh={load.reload}
    ListEmptyComponent={<Text style={styles.sub}>No hay publicaciones que mostrar.</Text>}
    ListFooterComponent={<View style={{ gap: 8 }}><Notice text={more.error}/>{cursor && <Button title={more.busy ? 'Cargando…' : 'Cargar más'} secondary disabled={more.busy} onPress={() => void more.run(async () => {
      const page = await api.request(path + '&cursor=' + encodeURIComponent(cursor), listingFeedResponseSchema);
      setItems(prev => [...new Map([...prev, ...page.items].map(row => [row.id, row])).values()]);
      setCursor(page.nextCursor);
    })}/>}</View>}
    renderItem={({ item }) => <Pressable accessibilityRole="button" onPress={() => open(item.id)} style={({ pressed }) => [styles.card, { opacity: pressed ? .72 : 1 }]}>
      {item.images[0] && <Image source={{ uri: api.origin + item.images[0] }} style={styles.image} resizeMode="cover"/>}
      <Text style={styles.sub}>{categoryLabel(item.category)}</Text>
      <Text style={styles.label}>{item.title}</Text>
      <Text style={[styles.label, { color: colors.blue }]}>{money(item.price)}</Text>
      <Text style={styles.sub}>{item.zoneName} · {item.distanceBucket}</Text>
    </Pressable>}/>;
}

export function Listing({ api, id, user, edit, chat }: {
  api: Api; id: string; user: PublicUser; edit: (row: PublicListing) => void; chat: (row: PublicInteraction) => void;
}) {
  const load = useResource(useCallback(signal => api.request('/listings/' + id, listingResponseSchema, { signal }), [api, id]));
  const task = useTask();
  if (load.loading) return <Loading/>;
  if (!load.data) return <Screen title="Publicación no disponible"><Notice text={load.error}/><Button title="Reintentar" onPress={load.reload}/></Screen>;
  const listing = load.data.listing;
  return <Screen title={listing.title} subtitle={listing.zoneName + ' · ' + listing.distanceBucket}>
    <View style={styles.card}>
      {listing.images.map(path => <Image key={path} source={{ uri: api.origin + path }} style={styles.image} resizeMode="contain"/>)}
      <Text style={[styles.title, { color: colors.blue }]}>{money(listing.price)}</Text>
      <Text style={styles.sub}>{listing.description}</Text>
      <Text style={styles.label}>Publicado por {listing.sellerName}</Text>
      <Notice text={task.error}/>
      {listing.sellerId === user.id ? <Button title="Editar publicación" onPress={() => edit(listing)}/>
        : <Button title={listing.status === 'activa' ? 'Contactar' : 'Publicación cerrada'} disabled={task.busy || listing.status !== 'activa'} onPress={() => void task.run(async () => {
          chat((await api.request('/listings/' + id + '/interactions', interactionResponseSchema, { method: 'POST' })).interaction);
        })}/>}
    </View>
  </Screen>;
}

export function Editor({ api, zones, user, listing, saved }: {
  api: Api; zones: PublicZone[]; user: PublicUser; listing?: PublicListing; saved: (id: string) => void;
}) {
  const [title, setTitle] = useState(listing?.title ?? '');
  const [description, setDescription] = useState(listing?.description ?? '');
  const [price, setPrice] = useState(listing?.price == null ? '' : String(listing.price));
  const [type, setType] = useState<string>(listing?.type ?? 'articulo');
  const [category, setCategory] = useState<string>(listing?.category ?? CATEGORIES[0]);
  const [zone, setZone] = useState(listing ? '' : user.zoneId ?? '');
  const [kept, setKept] = useState(listing?.images ?? []);
  const [photo, setPhoto] = useState<File>();
  const [persisted, setPersisted] = useState<string>();
  const task = useTask();
  async function upload(id: string) {
    if (!photo) return;
    if (!photo.exists) throw new Error('La foto ya no está disponible. Vuelve a elegirla.');
    const form = new FormData();
    form.append('images', photo);
    await api.request('/listings/' + id + '/images', listingResponseSchema, { method: 'POST', form });
  }
  const pick = () => void task.run(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: .7 });
    if (result.canceled) return;
    const image = result.assets[0];
    if (!image) return;
    const file = new File(image.uri);
    if (!file.exists || file.size === 0) throw new Error('No se pudo leer la foto. Elige otra imagen.');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type || image.mimeType || '') || file.size > MAX_IMAGE_BYTES) {
      throw new Error('Elige una imagen JPG, PNG o WebP de hasta 2 MiB.');
    }
    setPhoto(file);
  });
  if (persisted) return <Screen title="La publicación ya se guardó" subtitle="La foto no se confirmó. Abre la publicación para verificar si llegó o reintenta solo la foto.">
    <Notice text={task.error}/>
    <Button title="Ver publicación" disabled={task.busy} onPress={() => saved(persisted)}/>
    <Button title={photo ? 'Cambiar foto' : 'Elegir foto'} secondary disabled={task.busy} onPress={pick}/>
    <Button title="Reintentar foto" secondary disabled={task.busy || !photo} onPress={() => void task.run(async () => {
      const current = (await api.request('/listings/' + persisted, listingResponseSchema)).listing;
      // Una respuesta perdida puede ocultar un upload exitoso.
      if (current.images.length <= kept.length) await upload(persisted);
      saved(persisted);
    })}/>
  </Screen>;
  return <Screen title={listing ? 'Editar publicación' : 'Nueva publicación'} subtitle="Describe lo que ofreces y, si quieres, añade una foto.">
    <View style={styles.card}>
      <Field label="Título" value={title} onChangeText={setTitle} maxLength={80}/>
      <Field label="Descripción" value={description} onChangeText={setDescription} maxLength={1000} multiline style={{ minHeight: 108, textAlignVertical: 'top' }}/>
      <Field label="Precio en MXN" placeholder="Vacío: a convenir" keyboardType="decimal-pad" value={price} onChangeText={setPrice}/>
      <Choice label="Tipo" choices={types} value={type} onChange={setType}/>
      <Choice label="Categoría" choices={CATEGORIES.map(value => ({ value, label: categoryLabel(value) }))} value={category} onChange={setCategory}/>
      <Choice label="Zona de la publicación" choices={[
        ...(listing ? [{ value: '', label: 'Conservar zona' }] : []),
        ...zones.map(z => ({ value: z.id, label: z.name })),
      ]} value={zone} onChange={setZone}/>
    </View>
    <View style={styles.card}>
      <Text style={styles.label}>Fotos</Text>
      {kept.map((path, index) => <View key={path} style={{ gap: 8 }}>
        <Image source={{ uri: api.origin + path }} style={styles.image}/><Button title={'Quitar foto ' + (index + 1)} secondary disabled={task.busy} onPress={() => setKept(old => old.filter(p => p !== path))}/>
      </View>)}
      {photo && <Image source={{ uri: photo.uri }} style={styles.image}/>}
      <Button title={photo ? 'Cambiar foto' : 'Elegir foto'} secondary disabled={task.busy || kept.length >= MAX_LISTING_IMAGES || listing?.status === 'cerrada'} onPress={pick}/>
      {photo && <Button title="Quitar foto nueva" secondary disabled={task.busy} onPress={() => setPhoto(undefined)}/>}
    </View>
    <Notice text={task.error}/>
    <Button title={task.busy ? 'Guardando…' : listing ? 'Guardar cambios' : 'Publicar'} disabled={task.busy} onPress={() => void task.run(async () => {
      const values = { title, description, price: price.trim() === '' ? null : Number(price.trim().replace(',', '.')), type, category, ...(zone ? { zoneId: zone } : {}) };
      const body = listing
        ? validated(updateListingSchema, { ...values, images: kept }, 'Revisa título, descripción, precio y zona.')
        : validated(createListingSchema, values, 'Revisa título, descripción, precio y zona.');
      const result = await api.request('/listings' + (listing ? '/' + listing.id : ''), listingResponseSchema, { method: listing ? 'PATCH' : 'POST', json: body });
      if (photo) {
        try { await upload(result.listing.id); }
        catch (error) { setPersisted(result.listing.id); throw error; }
      }
      saved(result.listing.id);
    })}/>
  </Screen>;
}
