import { useEffect, useState, type FormEvent } from 'react';
import { CATEGORIES, createListingSchema, updateListingSchema, listingResponseSchema, imageUploadMetadataSchema, type PublicListing } from '@marketnear/shared';
import { useMarket, useLoad, useTask, validated } from '../context.js';
import { navigate } from '../lib/routes.js';
import { Empty, Feedback, Icon, labels, LoadError, Loading, PageHeading } from '../components.js';
export function ListingForm({ id }: { id?: string }) {
  const { api, user } = useMarket();
  const load = useLoad(signal => id ? api.request('/listings/' + id, listingResponseSchema, { signal }) : Promise.resolve(null), [api, id]);
  if (load.loading) return <Loading/>;
  if (load.error) return <LoadError error={load.error} retry={load.reload}/>;
  if (load.data?.listing.sellerId && load.data.listing.sellerId !== user.id) return <Empty title="Esta publicación tiene otro dueño">Solo su propietario puede editarla.</Empty>;
  return <Editor key={id ?? 'new'} listing={load.data?.listing}/>;
}
function Editor({ listing }: { listing: PublicListing | undefined }) {
  const { api, user, zones } = useMarket(); const task = useTask();
  const [type, setType] = useState(listing?.type ?? 'articulo'), [category, setCategory] = useState(listing?.category ?? 'hogar');
  const [title, setTitle] = useState(listing?.title ?? ''), [description, setDescription] = useState(listing?.description ?? '');
  const [price, setPrice] = useState(listing?.price === null || !listing ? '' : String(listing.price));
  const [zoneId, setZoneId] = useState(listing ? '' : user.zoneId ?? '');
  const [images, setImages] = useState(listing?.images ?? []), [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]), [partial, setPartial] = useState('');
  useEffect(() => {
    const urls = typeof URL.createObjectURL === 'function' ? files.map(file => URL.createObjectURL(file)) : [];
    setPreviews(urls); return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, [files]);
  function select(filesInput: FileList | null) {
    const selected = Array.from(filesInput ?? []);
    try {
      validated(imageUploadMetadataSchema, selected.map(file => ({ fieldname: 'images', size: file.size })), 'Elige de 1 a 3 fotos de hasta 2 MiB cada una.');
      if (images.length + selected.length > 3) throw new Error('Puedes tener hasta tres fotos en total.');
      if (selected.some(file => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) throw new Error('Usa fotos JPG, PNG o WebP.');
      task.setError(''); setFiles(selected);
    } catch (e) { task.setError(e instanceof Error ? e.message : 'Fotos inválidas.'); setFiles([]); }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    await task.run(async () => {
      const common = { type, category, title, description, price: price.trim() === '' ? null : Number(price),
        ...(zoneId ? { zoneId } : {}) };
      const body = listing ? validated(updateListingSchema, { ...common, images }, 'Revisa título (3–80), descripción (10–1000), precio y zona.')
        : validated(createListingSchema, common, 'Revisa título (3–80), descripción (10–1000), precio y zona.');
      const saved = await api.request('/listings' + (listing ? '/' + listing.id : ''), listingResponseSchema, { method: listing ? 'PATCH' : 'POST', body });
      if (files.length) {
        const data = new FormData(); files.forEach(file => data.append('images', file));
        try { await api.request('/listings/' + saved.listing.id + '/images', listingResponseSchema, { method: 'POST', body: data }); }
        catch (error) { setPartial(saved.listing.id); task.setError('La publicación se guardó, pero no pudimos subir las fotos. ' + (error instanceof Error ? error.message : 'Intenta otra foto.')); return; }
      }
      navigate('publicaciones/' + saved.listing.id);
    });
  }
  if (partial) return <><PageHeading eyebrow="GUARDADO PARCIAL" title="Tu publicación ya está guardada"/><section className="panel form-panel"><Feedback error={task.error}/><p>No necesitas publicarla otra vez. Puedes corregir las fotos desde la edición.</p><div className="actions"><a className="button" href={'#/editar/' + partial}>Continuar editando fotos</a><a className="button secondary" href={'#/publicaciones/' + partial}>Ver publicación</a></div></section></>;
  return <><a className="back-link" href={listing ? '#/publicaciones/' + listing.id : '#/mis-publicaciones'}>← Volver</a><PageHeading eyebrow={listing ? 'DALE TU TOQUE' : 'COMPARTE ALGO BUENO'} title={listing ? 'Editar publicación' : 'Lo que tienes puede ser lo que alguien busca.'}>Los pequeños intercambios hacen una gran comunidad.</PageHeading>
    <form className="editor-layout" onSubmit={submit} aria-describedby="listing-feedback"><section className="panel form-panel"><div className="form-section-title"><span>01</span><h2>Cuéntanos qué compartes</h2></div>
      <div className="form-row"><label>Tipo<select value={type} onChange={e => setType(e.target.value as typeof type)} disabled={task.busy}><option value="articulo">Artículo</option><option value="servicio">Servicio</option></select></label><label>Categoría<select value={category} onChange={e => setCategory(e.target.value as typeof category)} disabled={task.busy}>{CATEGORIES.map(value => <option key={value} value={value}>{labels[value]}</option>)}</select></label></div>
      <label>Título<input aria-label="Título" required minLength={3} maxLength={80} placeholder="Por ejemplo: Mesa de madera en buen estado" value={title} onChange={e => setTitle(e.target.value)} disabled={task.busy}/><small>{title.length}/80</small></label>
      <label>Descripción<textarea aria-label="Descripción" required minLength={10} maxLength={1000} rows={5} placeholder="Cuenta los detalles que te gustaría saber si estuvieras buscando algo así…" value={description} onChange={e => setDescription(e.target.value)} disabled={task.busy}/><small>{description.length}/1000 · Evita incluir datos personales.</small></label>
      <div className="form-row"><label>Precio en MXN<input aria-label="Precio en MXN" type="number" inputMode="decimal" min="0" step="0.01" placeholder="A convenir" value={price} onChange={e => setPrice(e.target.value)} disabled={task.busy}/><small>Déjalo vacío para acordarlo por chat.</small></label><label>Zona de la publicación<select aria-label="Zona de la publicación" value={zoneId} required={!listing} onChange={e => setZoneId(e.target.value)} disabled={task.busy}><option value="">{listing ? 'Conservar: ' + listing.zoneName : 'Elige una zona'}</option>{zones.map(zone => <option key={zone.id} value={zone.id}>{zone.name}</option>)}</select><small>Esta zona será visible en tu publicación.</small></label></div>
    </section><aside className="panel form-panel photo-panel"><div className="form-section-title"><span>02</span><h2>Una foto dice mucho</h2></div><label className="upload-area"><Icon name="image" size={34}/><strong>Fotos</strong><span>Hasta 3 fotos · JPG, PNG o WebP<br/>Máximo 2 MiB cada una</span><input aria-label="Fotos" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e => { select(e.target.files); e.target.value = ''; }} disabled={task.busy}/></label>
      <div className="photo-previews">{images.map((image, i) => <div key={image}><img src={image} alt={'Foto guardada ' + (i + 1)}/><button type="button" className="photo-remove" aria-label={'Retirar foto guardada ' + (i + 1)} disabled={task.busy} onClick={() => setImages(current => current.filter(src => src !== image))}>×</button></div>)}{files.map((file, i) => <div key={i}>{previews[i] && <img src={previews[i]} alt={'Foto nueva ' + (i + 1)}/>}<span className="file-name">{file.name}</span><button type="button" className="photo-remove" disabled={task.busy} aria-label={'Retirar foto nueva ' + (i + 1)} onClick={() => setFiles(current => current.filter((_, n) => n !== i))}>×</button></div>)}</div><p className="tip"><Icon name="leaf"/>Fotos claras, luz natural y detalles honestos ayudan a conectar mejor.</p></aside>
    <div className="editor-actions panel">
      <div><p className="subtle">Las fotos y el precio son opcionales.</p><div id="listing-feedback"><Feedback error={task.error}/></div></div>
      <div className="actions"><a className="button secondary" href="#/mis-publicaciones">Cancelar</a><button className="button" type="submit" disabled={task.busy}>{task.busy ? 'Guardando…' : listing ? 'Guardar cambios' : 'Publicar ahora'}<Icon name="arrow"/></button></div>
    </div></form>
  </>;
}
