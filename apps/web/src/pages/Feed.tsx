import { useEffect, useState, type FormEvent } from 'react';
import { CATEGORIES, DISTANCE_BUCKETS, listingFeedResponseSchema, listingQuerySchema, type PublicListing } from '@marketnear/shared';
import { useLoad, useMarket, validated } from '../context.js';
import { Empty, Icon, labels, LoadError, Loading, PageHeading, formatPrice, formatDate, type IconName } from '../components.js';

const categoryIcons: Record<string, IconName> = {
  hogar: 'home', tecnologia: 'monitor', ropa: 'shirt', vehiculos: 'car',
  alimentos: 'food', servicios: 'tools', otros: 'grid',
};

export function ListingCard({ listing, mine = false }: { listing: PublicListing; mine?: boolean }) {
  return <article className="product-card">
    <a href={'#/publicaciones/' + listing.id} className="listing-card">
      <div className="listing-image">
        {listing.images[0] ? <img src={listing.images[0]} alt={listing.title} loading="lazy"/>
          : <div className={'image-placeholder category-' + listing.category}>
            <Icon name={categoryIcons[listing.category] ?? 'bag'} size={48}/><span>{labels[listing.category]}</span>
          </div>}
        <span className="image-badge">{listing.status === 'cerrada' ? 'Cerrada' : labels[listing.type]}</span>
      </div>
      <div className="listing-card-body">
        <div className="card-topline"><span>{labels[listing.category]}</span><span>{formatDate(listing.createdAt)}</span></div>
        <h2>{listing.title}</h2><strong className="price">{formatPrice(listing.price)}</strong>
        <div className="card-location"><Icon name="pin" size={14}/><span>{listing.zoneName}</span><b>{listing.distanceBucket}</b></div>
        <div className="card-seller"><span>{listing.sellerName}</span><Icon name="arrow" size={16}/></div>
      </div>
    </a>
    {mine && <div className="card-management">
      <a href={'#/editar/' + listing.id}><Icon name="sliders" size={16}/>Editar</a>
      <a href={'#/publicaciones/' + listing.id}>Administrar<Icon name="arrow" size={16}/></a>
    </div>}
  </article>;
}

export function Feed({ mine = false, initialSearch = '', initialCategory = '' }: {
  mine?: boolean; initialSearch?: string; initialCategory?: string;
}) {
  const { api, user, zones } = useMarket();
  const [filters, setFilters] = useState({ q: initialSearch.slice(0, 80),
    category: CATEGORIES.some(category => category === initialCategory) ? initialCategory : '', type: '', distance: '' });
  const [search, setSearch] = useState(initialSearch.slice(0, 80));
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [cursor, setCursor] = useState<string | null>(null);
  const [items, setItems] = useState<PublicListing[]>([]);
  const base = new URLSearchParams({ limit: '12', ...(mine ? { mine: 'true' } : {}) });
  Object.entries(filters).forEach(([key, value]) => { if (value) base.set(key, value); });
  const query = base.toString() + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '');
  const load = useLoad(signal => {
    validated(listingQuerySchema, Object.fromEntries(new URLSearchParams(query)), 'Revisa los filtros de búsqueda.');
    return api.request('/listings?' + query, listingFeedResponseSchema, { signal });
  }, [api, query]);
  useEffect(() => {
    if (load.data) {
      const page = load.data;
      setItems(previous => cursor ? [...new Map([...previous, ...page.items].map(row => [row.id, row])).values()] : page.items);
    }
  }, [load.data]);
  function change(next: Partial<typeof filters>) {
    if (Object.entries(next).every(([key, value]) => filters[key as keyof typeof filters] === value)) return;
    setCursor(null); setItems([]); setFilters(current => ({ ...current, ...next }));
  }
  function submit(event: FormEvent) { event.preventDefault(); change({ q: search.trim() }); }
  function clear() {
    if (!mine && (initialSearch || initialCategory)) window.location.hash = '/explorar';
    setSearch(''); change({ q: '', category: '', type: '', distance: '' });
  }
  const filtered = Object.values(filters).some(Boolean);
  const zone = zones.find(row => row.id === user.zoneId);

  return <>
    <PageHeading eyebrow={mine ? 'TU ESPACIO' : 'MARKETPLACE'} title={mine ? 'Mis publicaciones' : 'Tu comunidad. Tu mercado.'}
      action={<a className="button" href="#/publicar"><Icon name="plus"/>Nueva publicación</a>}>
      {mine ? 'Edita tus anuncios y mantén tus oportunidades al día.' : 'Encuentra lo que necesitas y conecta con personas de cerca.'}
    </PageHeading>
    <div className="market-layout"><div className="market-content">
      {!mine && !filters.q && <section className="market-hero">
        <div><p className="hero-location"><Icon name="pin" size={16}/>{zone?.municipality ?? 'Tu comunidad'}</p>
          <h2>Lo que buscas,<br/><span>más cerca.</span></h2><p>Artículos con otra historia.<br/>Servicios de gente de tu comunidad.</p>
          <a href="#/publicar">Dale una nueva oportunidad a lo tuyo<Icon name="arrow" size={18}/></a>
        </div>
        <div className="hero-categories" aria-label="Descubre por categoría">
          {(['hogar', 'tecnologia', 'servicios'] as const).map(category => <button type="button" key={category} aria-label={'Explorar ' + labels[category]}
            aria-pressed={filters.category === category} onClick={() => change({ category })}>
            <span><Icon name={categoryIcons[category]!} size={30}/></span><strong>{labels[category]}</strong><Icon name="arrow" size={16}/>
          </button>)}
        </div>
      </section>}
      <div className="category-list" role="group" aria-label="Categorías">
        <button type="button" className="category-chip" aria-pressed={!filters.category} onClick={() => change({ category: '' })}><Icon name="grid" size={18}/>Todo</button>
        {CATEGORIES.map(category => <button key={category} type="button" className="category-chip"
          aria-pressed={filters.category === category} onClick={() => change({ category })}>
          <Icon name={categoryIcons[category]!} size={18}/>{labels[category]}
        </button>)}
      </div>
      <form className={'market-filters' + (mine ? ' with-search' : '')} onSubmit={submit}>
        {mine && <div className="search-control"><label htmlFor="feed-search">Buscar en mis publicaciones</label>
          <div className="search-field"><Icon name="search"/><input id="feed-search" type="search" maxLength={80}
            placeholder="Título o descripción…" value={search} onChange={event => setSearch(event.target.value)}/>
            <button className="button small" type="submit">Buscar</button></div>
        </div>}
        <div className="filter-selects">
          <label>Tipo<select value={filters.type} onChange={event => change({ type: event.target.value })}>
            <option value="">Todos los tipos</option><option value="articulo">Artículos</option><option value="servicio">Servicios</option>
          </select></label>
          <label>Distancia<select value={filters.distance} onChange={event => change({ distance: event.target.value })}>
            <option value="">Cualquier distancia</option>{DISTANCE_BUCKETS.map(bucket => <option key={bucket} value={bucket}>{bucket}</option>)}
          </select></label>
          <button type="button" className="text-button clear-filters" disabled={!search && !filtered} onClick={clear}>Limpiar filtros</button>
        </div>
      </form>
      <div className="results-toolbar"><div>
        <h2>{filters.q ? 'Resultados para “' + filters.q + '”' : mine ? 'Tus artículos y servicios' : 'Descubre cerca de ti'}</h2>
        <p>{load.loading ? 'Buscando publicaciones…' : 'Más recientes primero'}</p>
      </div><div className="view-switch" role="group" aria-label="Presentación de resultados">
        <button type="button" aria-label="Ver en cuadrícula" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><Icon name="grid"/></button>
        <button type="button" aria-label="Ver en lista" aria-pressed={view === 'list'} onClick={() => setView('list')}><Icon name="list"/></button>
      </div></div>
      {load.error ? <LoadError error={load.error} retry={load.reload}/> : <>
        {items.length > 0 && <div className={'listing-grid' + (view === 'list' ? ' listing-list' : '')}>
          {items.map(row => <ListingCard key={row.id} listing={row} mine={mine}/>)}
        </div>}
        {load.loading && <Loading label="Buscando cerca de ti…"/>}
        {!load.loading && items.length === 0 && <Empty title={filtered ? 'Todavía no hay coincidencias' : mine ? 'Tu primera publicación te espera' : 'Tu comunidad empieza contigo'}
          action={filtered ? <button className="button secondary" onClick={clear}>Ver todas las publicaciones</button>
            : <a className="button secondary" href="#/publicar">Publicar algo</a>}>
          {filtered ? 'Prueba otra búsqueda o amplía los filtros.' : 'Comparte un artículo o servicio para que tus vecinos lo encuentren aquí.'}
        </Empty>}
        {!load.loading && load.data?.nextCursor && <div className="load-more"><button className="button secondary"
          onClick={() => setCursor(load.data!.nextCursor)}>Cargar más publicaciones</button></div>}
      </>}
    </div><aside className="market-rail" aria-label="Accesos de tu comunidad">
      <section className="community-card"><div className="community-cover"><Icon name="pin" size={25}/></div>
        <span className="avatar">{(user.name ?? user.email).slice(0, 1).toUpperCase()}</span>
        <h2>Hola, {user.name?.split(' ')[0] ?? 'vecino'}</h2><p>{zone?.name ?? 'Tu comunidad'}</p>
        <a href="#/mis-publicaciones"><Icon name="bag"/>Mis publicaciones<Icon name="arrow" size={16}/></a>
        <a href="#/chats"><Icon name="chat"/>Mis chats<Icon name="arrow" size={16}/></a>
      </section>
      <section className="rail-publish"><span><Icon name="image"/></span><h2>Lo tuyo puede ser<br/>justo lo que buscan.</h2>
        <p>Comparte un artículo o servicio con tu comunidad.</p><a className="button" href="#/publicar"><Icon name="plus"/>Crear publicación</a>
      </section>
      <a className="rail-location" href="#/perfil"><Icon name="pin"/><span><strong>Explora desde tu zona</strong><small>{zone?.name ?? 'Elige tu zona'}</small></span><Icon name="arrow" size={16}/></a>
    </aside></div>
  </>;
}
