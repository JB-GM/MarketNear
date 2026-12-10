import { useEffect, useState } from 'react';
import { reviewsResponseSchema, type PublicReview } from '@marketnear/shared';
import { useLoad, useMarket } from '../context.js';
import { Empty, Icon, Loading, LoadError, PageHeading, formatDate } from '../components.js';
export function Reviews({ id }: { id: string }) {
  const { api, user } = useMarket(); const [before, setBefore] = useState<string | null>(null), [items, setItems] = useState<PublicReview[]>([]);
  const load = useLoad(signal => api.request('/users/' + id + '/reviews?limit=20' + (before ? '&before=' + before : ''), reviewsResponseSchema, { signal }), [api, id, before]);
  useEffect(() => { if (load.data) { const page = load.data; setItems(previous => before ? [...new Map([...previous, ...page.items].map(row => [row.id, row])).values()] : page.items); } }, [load.data]);
  if (!load.data && load.loading) return <Loading/>;
  if (load.error) return <LoadError error={load.error} retry={load.reload}/>;
  const data = load.data;
  return <><a className="back-link" href={id === user.id ? '#/perfil' : '#/explorar'}>← Volver</a><PageHeading eyebrow="EXPERIENCIAS DE LA COMUNIDAD" title={'Reseñas de ' + (data?.user.name ?? 'Usuario')}>Historias de personas que ya conectaron.</PageHeading>
    <div className="reviews-layout"><aside className="panel rating-summary"><span className="rating-large">{data?.summary.averageRating ?? '—'}</span><div className="stars" aria-label={data?.summary.averageRating ? 'Promedio de ' + data.summary.averageRating + ' de 5' : 'Sin calificaciones'}>{Array.from({ length: 5 }, (_, i) => <Icon key={i} name="star" size={23} filled={i < Math.round(data?.summary.averageRating ?? 0)}/>)}</div><p>{reviewCountLabel(data?.summary.count ?? 0)}</p><small>Solo después de completar una interacción.</small></aside><section className="review-list">{items.map(row => <article className="panel review-card" key={row.id}><div className="review-top"><span className="avatar">{row.author.name.slice(0, 1).toUpperCase()}</span><div><h2>{row.author.name}</h2><small>{formatDate(row.createdAt)}</small></div><span className="review-rating" aria-label={'Calificación ' + row.rating + ' de 5'}><Icon name="star" size={16} filled/>{row.rating}/5</span></div>{row.comment ? <p className="user-text">{row.comment}</p> : <p className="subtle">Sin comentario.</p>}</article>)}{!load.loading && items.length === 0 && <Empty title="Las buenas experiencias se van sumando">Todavía no hay reseñas para mostrar.</Empty>}{load.loading && <Loading/>}{!load.loading && data?.nextBefore && <button className="button secondary" onClick={() => setBefore(data.nextBefore)}>Cargar más reseñas</button>}</section></div>
  </>;
}
export function reviewCountLabel(count: number) { return count + (count === 1 ? ' reseña recibida' : ' reseñas recibidas'); }
