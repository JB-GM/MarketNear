import { useEffect, useState, type FormEvent } from 'react';
import { CATEGORIES, DISTANCE_BUCKETS, listingFeedResponseSchema, listingQuerySchema, type PublicListing } from '@marketnear/shared';
import { useLoad, useMarket, validated } from '../context.js';
import { Empty, Icon, labels, LoadError, Loading, PageHeading, formatPrice, formatDate } from '../components.js';
export function ListingCard({ listing }: { listing: PublicListing }) {
  return <a href={'#/publicaciones/' + listing.id} className="listing-card"><div className="listing-image">{listing.images[0] ? <img src={listing.images[0]} alt={listing.title} loading="lazy"/> : <div className={'image-placeholder category-' + listing.category}><Icon name={listing.type === 'servicio' ? 'user' : 'bag'} size={48}/><span>{labels[listing.category]}</span></div>}<span className="image-badge">{listing.status === 'cerrada' ? 'Cerrada' : labels[listing.type]}</span></div><div className="listing-card-body"><div className="card-topline"><span>{labels[listing.category]}</span><span>{formatDate(listing.createdAt)}</span></div><h2>{listing.title}</h2><strong className="price">{formatPrice(listing.price)}</strong><div className="card-location"><Icon name="pin" size={15}/><span>{listing.zoneName}</span><b>{listing.distanceBucket}</b></div></div></a>;
}
export function Feed({ mine = false }: { mine?: boolean }) {
  const { api } = useMarket();
  const [filters, setFilters] = useState({ q: '', category: '', type: '', distance: '' });
  const [search, setSearch] = useState('');
  const [cursor, setCursor] = useState<string | null>(null), [items, setItems] = useState<PublicListing[]>([]);
  const base = new URLSearchParams({ limit: '12', ...(mine ? { mine: 'true' } : {}) });
  Object.entries(filters).forEach(([key, value]) => { if (value) base.set(key, value); });
  const queryBase = base.toString();
  const query = queryBase + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '');
  const load = useLoad(signal => {
    validated(listingQuerySchema, Object.fromEntries(new URLSearchParams(query)), 'Revisa los filtros de búsqueda.');
    return api.request('/listings?' + query, listingFeedResponseSchema, { signal });
  }, [api, query]);
  useEffect(() => { if (load.data) { const page = load.data; setItems(previous => cursor ? [...new Map([...previous, ...page.items].map(row => [row.id, row])).values()] : page.items); } }, [load.data]);
  function change(next: Partial<typeof filters>) {
    if (Object.entries(next).every(([key, value]) => filters[key as keyof typeof filters] === value)) return;
    setCursor(null); setItems([]); setFilters(current => ({ ...current, ...next }));
  }
  function submit(e: FormEvent) { e.preventDefault(); change({ q: search.trim() }); }
  return <><PageHeading eyebrow={mine ? 'LO QUE COMPARTES' : 'TU MERCADO LOCAL'} title={mine ? 'Mis publicaciones' : 'Descubre lo bueno de cerca.'} action={<a className="button" href="#/publicar"><Icon name="plus"/>Nueva publicación</a>}>{mine ? 'Un solo lugar para cuidar todo lo que publicas.' : 'Artículos, servicios y buenas oportunidades en tu comunidad.'}</PageHeading>
    {!mine && <section className="community-banner">
      <div className="banner-copy"><span className="small-badge"><Icon name="pin" size={16}/> Mercado de tu comunidad</span>
        <h2>Hay mucho por descubrir<br/>a la vuelta de ti.</h2>
        <p>Compra local, encuentra ayuda y dale otra vida a lo que tienes.</p>
      </div>
      <div className="banner-art" aria-hidden="true"><span className="art-ring"/><span className="art-house"><Icon name="bag" size={50}/></span><span className="art-leaf"><Icon name="leaf" size={32}/></span><span className="art-pin"><Icon name="pin" size={30}/></span></div>
    </section>}
    <form className="filter-panel" onSubmit={submit}>
      <div className="search-control">
        <label htmlFor="feed-search">Buscar publicaciones</label>
        <div className="search-field"><Icon name="search"/><input id="feed-search" type="search" maxLength={80} placeholder="Ej. bicicleta, escritorio…" value={search} onChange={e => setSearch(e.target.value)}/><button className="button small" type="submit">Buscar</button></div>
      </div>
      <div className="filter-selects">
        <label>Tipo<select value={filters.type} onChange={e => change({ type: e.target.value })}><option value="">Todos los tipos</option><option value="articulo">Artículos</option><option value="servicio">Servicios</option></select></label>
        <label>Distancia<select value={filters.distance} onChange={e => change({ distance: e.target.value })}><option value="">Cualquier distancia</option>{DISTANCE_BUCKETS.map(bucket => <option key={bucket} value={bucket}>{bucket}</option>)}</select></label>
        <button type="button" className="text-button clear-filters" disabled={!search && !Object.values(filters).some(Boolean)} onClick={() => { setSearch(''); change({ q: '', category: '', type: '', distance: '' }); }}>Limpiar filtros</button>
      </div>
    </form>
    <div className="category-list" role="group" aria-label="Categorías">
      <button type="button" className="category-chip" aria-pressed={!filters.category} onClick={() => change({ category: '' })}><Icon name="grid" size={16}/>Todo</button>
      {CATEGORIES.map(category => <button key={category} type="button" className="category-chip" aria-pressed={filters.category === category} onClick={() => change({ category })}>{labels[category]}</button>)}
    </div>
    <div className="section-title"><h2>{mine ? 'Tus artículos y servicios' : 'Publicaciones de tu comunidad'}</h2><span>Más recientes primero</span></div>
    {load.error ? <LoadError error={load.error} retry={load.reload}/> : <>
      {items.length > 0 && <div className="listing-grid">{items.map(row => <ListingCard key={row.id} listing={row}/>)}</div>}
      {load.loading && <Loading label="Buscando cerca de ti…"/>}
      {!load.loading && items.length === 0 && <Empty title={filters.q || filters.category || filters.type || filters.distance ? 'Todavía no hay coincidencias' : mine ? 'Tu primera publicación te espera' : 'Tu comunidad empieza contigo'} action={<a className="button secondary" href="#/publicar">Publicar algo</a>}>{filters.q || filters.category || filters.type || filters.distance ? 'Prueba otra búsqueda o amplía los filtros.' : 'Comparte un artículo o servicio para que tus vecinos lo encuentren aquí.'}</Empty>}
      {!load.loading && load.data?.nextCursor && <div className="load-more"><button className="button secondary" onClick={() => setCursor(load.data!.nextCursor)}>Cargar más publicaciones</button></div>}
    </>}
  </>;
}
