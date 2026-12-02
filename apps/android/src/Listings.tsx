import { useTheme } from './theme';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import {
  CATEGORIES, MAX_IMAGE_BYTES, MAX_LISTING_IMAGES, createListingSchema, updateListingSchema,
  listingResponseSchema, type PublicListing, type PublicUser, type PublicZone,
} from '@marketnear/shared';
import { type Api, validated } from './api';
import { useTask } from './hooks';
import { Button, Choice, Field, Notice, Screen} from './ui';

const categories = [
  'Hogar', 'Tecnología', 'Ropa', 'Vehículos', 'Alimentos', 'Servicios', 'Otros',
];
const categoryLabel = (value: string) => categories[CATEGORIES.findIndex(category => category === value)] ?? value;
const types = [{ value: 'articulo', label: 'Artículo' }, { value: 'servicio', label: 'Servicio' }];

export { Explore, Listing } from './Catalog';

export function Editor({ api, zones, user, listing, saved, onDirty }: {
  api: Api; zones: PublicZone[]; user: PublicUser; listing?: PublicListing; saved: (id: string) => void; onDirty?: (value: boolean) => void;
}) {
  const { colors, styles } = useTheme();
  const [title, setTitle] = useState(listing?.title ?? '');
  const [description, setDescription] = useState(listing?.description ?? '');
  const [price, setPrice] = useState(listing?.price == null ? '' : String(listing.price));
  const [type, setType] = useState<string>(listing?.type ?? 'articulo');
  const [category, setCategory] = useState<string>(listing?.category ?? CATEGORIES[0]);
  const [zone, setZone] = useState(listing ? '' : user.zoneId ?? '');
  const [kept, setKept] = useState(listing?.images ?? []);
  const [photos, setPhotos] = useState<File[]>([]);
  const [persisted, setPersisted] = useState<string>();
  const task = useTask();
  useEffect(() => {
    onDirty?.(title !== (listing?.title ?? '') || description !== (listing?.description ?? '') || price !== (listing?.price == null ? '' : String(listing.price)) ||
      type !== (listing?.type ?? 'articulo') || category !== (listing?.category ?? CATEGORIES[0]) || zone !== (listing ? '' : user.zoneId ?? '') ||
      kept.join(',') !== (listing?.images ?? []).join(',') || photos.length > 0);
    return () => onDirty?.(false);
  }, [title, description, price, type, category, zone, kept, photos, listing, user.zoneId, onDirty]);
  async function upload(id: string) {
    if (!photos.length) return;
    if (photos.some(photo => !photo.exists)) throw new Error('Una foto ya no está disponible. Vuelve a elegirla.');
    const form = new FormData();
    for (const photo of photos) form.append('images', photo);
    await api.request('/listings/' + id + '/images', listingResponseSchema, { method: 'POST', form });
  }
  const pick = () => void task.run(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: .7, allowsMultipleSelection: true, selectionLimit: MAX_LISTING_IMAGES - kept.length });
    if (result.canceled) return;
    if (result.assets.length > MAX_LISTING_IMAGES - kept.length) throw new Error('Solo puedes guardar tres fotos por publicación.');
    const selected = result.assets.map(image => {
      const file = new File(image.uri);
      if (!file.exists || file.size === 0) throw new Error('No se pudo leer una foto. Elige otra imagen.');
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type || image.mimeType || '') || file.size > MAX_IMAGE_BYTES) throw new Error('Cada foto debe ser JPG, PNG o WebP de hasta 2 MiB.');
      return file;
    });
    setPhotos(selected);
  });
  if (persisted) return <Screen title="La publicación ya se guardó" subtitle="La foto no se confirmó. Abre la publicación para verificar si llegó o reintenta solo la foto.">
    <Notice text={task.error}/>
    <Button title="Ver publicación" disabled={task.busy} onPress={() => saved(persisted)}/>
    <Button title={photos.length ? 'Cambiar fotos' : 'Elegir fotos'} secondary disabled={task.busy} onPress={pick}/>
    <Button title="Reintentar fotos" secondary disabled={task.busy || !photos.length} onPress={() => void task.run(async () => {
      const current = (await api.request('/listings/' + persisted, listingResponseSchema)).listing;
      // Una respuesta perdida puede ocultar un upload exitoso.
      if (current.images.length <= kept.length) await upload(persisted);
      saved(persisted);
    })}/>
  </Screen>;
  return <Screen title={listing ? 'Editar publicación' : 'Comparte algo con tu comunidad'} subtitle="Añade una descripción clara y hasta tres fotos para que otras personas conozcan lo que ofreces.">
    <View style={styles.card}>
      <Field label="Título" value={title} onChangeText={setTitle} maxLength={80} editable={!task.busy} helper={title.length + '/80 caracteres'}/>
      <Field label="Descripción" value={description} onChangeText={setDescription} maxLength={1000} editable={!task.busy} multiline style={{ minHeight: 128, textAlignVertical: 'top' }} helper={description.length + '/1000 caracteres'}/>
      <Field label="Precio en MXN" placeholder="Vacío: a convenir" keyboardType="decimal-pad" maxLength={16} value={price} onChangeText={setPrice} editable={!task.busy}/>
      <Choice label="Tipo" choices={types} value={type} onChange={setType} disabled={task.busy}/>
      <Choice label="Categoría" choices={CATEGORIES.map(value => ({ value, label: categoryLabel(value) }))} value={category} onChange={setCategory} disabled={task.busy}/>
      <Choice label="Zona de la publicación" choices={[
        ...(listing ? [{ value: '', label: 'Conservar zona' }] : []),
        ...zones.map(z => ({ value: z.id, label: z.name })),
      ]} value={zone} onChange={setZone} disabled={task.busy}/>
    </View>
    <View style={styles.card}>
      <Text style={styles.label}>Fotos · {kept.length + photos.length}/3</Text><Text style={styles.sub}>JPG, PNG o WebP. Hasta 2 MiB por foto. La primera será la portada.</Text>
      {kept.map((path, index) => <View key={path} style={{ gap: 8 }}>
        <Image source={{ uri: api.origin + path }} style={styles.image}/><Button title={'Quitar foto ' + (index + 1)} secondary disabled={task.busy} onPress={() => setKept(old => old.filter(p => p !== path))}/>
      </View>)}
      {photos.map((photo, index) => <View key={photo.uri} style={{ gap: 8 }}><Image accessibilityLabel={'Foto nueva ' + (index + 1)} source={{ uri: photo.uri }} style={styles.image}/><Button title={'Quitar foto nueva ' + (index + 1)} secondary disabled={task.busy} onPress={() => setPhotos(current => current.filter((_, position) => position !== index))}/></View>)}
      <Button title={photos.length ? 'Cambiar fotos nuevas' : 'Elegir fotos'} secondary disabled={task.busy || kept.length >= MAX_LISTING_IMAGES || listing?.status === 'cerrada'} onPress={pick}/>
    </View>
    <Notice text={task.error}/>
    <Button title={task.busy ? 'Guardando…' : listing ? 'Guardar cambios' : 'Publicar'} disabled={task.busy} onPress={() => void task.run(async () => {
      const values = { title, description, price: price.trim() === '' ? null : Number(price.trim().replace(',', '.')), type, category, ...(zone ? { zoneId: zone } : {}) };
      const body = listing
        ? validated(updateListingSchema, { ...values, images: kept }, 'Revisa título, descripción, precio y zona.')
        : validated(createListingSchema, values, 'Revisa título, descripción, precio y zona.');
      const result = await api.request('/listings' + (listing ? '/' + listing.id : ''), listingResponseSchema, { method: listing ? 'PATCH' : 'POST', json: body });
      if (photos.length) {
        try { await upload(result.listing.id); }
        catch (error) { setPersisted(result.listing.id); throw error; }
      }
      saved(result.listing.id);
    })}/>
  </Screen>;
}
