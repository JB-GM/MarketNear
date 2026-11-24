import { useState, type FormEvent } from 'react';
import { z } from 'zod';
import { listingResponseSchema, interactionResponseSchema, createReportSchema, reportResponseSchema, REPORT_REASONS } from '@marketnear/shared';
import { useLoad, useMarket, useTask, validated } from '../context.js';
import { navigate } from '../lib/routes.js';
import { Confirm, Feedback, Icon, labels, LoadError, Loading, Modal, formatPrice, formatDate } from '../components.js';
export function Listing({ id }: { id: string }) {
  const { api, user } = useMarket(); const task = useTask(); const reportTask = useTask();
  const load = useLoad(signal => api.request('/listings/' + id, listingResponseSchema, { signal }), [api, id]);
  const [photo, setPhoto] = useState(0), [remove, setRemove] = useState(false), [report, setReport] = useState(false);
  const [reason, setReason] = useState('spam'), [reported, setReported] = useState(false);
  const listing = load.data?.listing;
  async function contact() { await task.run(async () => { const result = await api.request('/listings/' + id + '/interactions', interactionResponseSchema, { method: 'POST' }); navigate('chat/' + result.interaction.id); }); }
  async function toggle() { await task.run(async () => { await api.request('/listings/' + id, listingResponseSchema, { method: 'PATCH', body: { status: listing!.status === 'activa' ? 'cerrada' : 'activa' } }); load.reload(); }); }
  async function reportSubmit(e: FormEvent) {
    e.preventDefault(); await reportTask.run(async () => { const body = validated(createReportSchema, { reason }, 'Elige un motivo válido.'); await api.request('/listings/' + id + '/reports', reportResponseSchema, { method: 'POST', body }); setReported(true); setReport(false); });
  }
  if (load.loading) return <Loading/>;
  if (load.error || !listing) return <LoadError error={load.error || 'Publicación no disponible.'} retry={load.reload}/>;
  const own = listing.sellerId === user.id;
  return <><a className="back-link" href={own ? '#/mis-publicaciones' : '#/explorar'}>← Volver a {own ? 'mis publicaciones' : 'explorar'}</a>
    <div className="detail-layout"><section className="gallery"><div className="gallery-main">{listing.images[photo] ? <img src={listing.images[photo]} alt={listing.title}/> : <div className="detail-placeholder"><Icon name="bag" size={80}/><span>Sin fotos por ahora</span></div>}<span className="image-badge">{listing.status === 'cerrada' ? 'Cerrada' : labels[listing.type]}</span></div>{listing.images.length > 1 && <div className="gallery-thumbs">{listing.images.map((src, i) => <button key={src} className={photo === i ? 'selected' : ''} aria-label={'Ver foto ' + (i + 1)} aria-pressed={photo === i} onClick={() => setPhoto(i)}><img src={src} alt=""/></button>)}</div>}</section>
    <section className="detail-content"><p className="eyebrow">{labels[listing.category]} · {formatDate(listing.createdAt)}</p><h1>{listing.title}</h1><p className="detail-price">{formatPrice(listing.price)}</p><div className="detail-zone"><Icon name="pin"/>{listing.zoneName}<span className="distance-pill">{listing.distanceBucket}</span></div><div className="detail-description"><h2>Un poco más sobre esto</h2><p>{listing.description}</p></div><a className="seller-card" href={'#/resenas/' + listing.sellerId}><span className="avatar">{listing.sellerName.slice(0, 1).toUpperCase()}</span><span><small>PUBLICADO POR</small><strong>{listing.sellerName}</strong><span>Ver reseñas</span></span><Icon name="arrow"/></a><Feedback error={task.error} success={reported ? 'Reporte recibido. Gracias por ayudarnos a cuidar la comunidad.' : ''}/>
      {own ? <div className="owner-actions manage-actions"><a className="button" href={'#/editar/' + id}>Editar publicación</a><button className="button secondary" disabled={task.busy} onClick={() => void toggle()}>{listing.status === 'activa' ? 'Cerrar publicación' : 'Reabrir publicación'}</button><button className="text-button danger-text" disabled={task.busy} onClick={() => setRemove(true)}>Retirar publicación</button></div>
        : <div className="owner-actions"><button className="button wide" disabled={task.busy || listing.status !== 'activa'} onClick={() => void contact()}><Icon name="chat"/>{task.busy ? 'Abriendo conversación…' : listing.status === 'activa' ? 'Contactar al vendedor' : 'Publicación cerrada'}</button><button className="text-button" onClick={() => setReport(true)}>Reportar publicación</button><p className="tip">Acuerda los detalles directamente con el vendedor.</p></div>}
    </section></div>
    {remove && <Confirm title="¿Retirar esta publicación?" text="Dejará de aparecer en el mercado. Los chats y las reseñas existentes se conservarán. Esta acción no se puede deshacer desde la web." label="Retirar publicación" busy={task.busy} error={task.error} onCancel={() => setRemove(false)} onConfirm={() => void task.run(async () => { await api.request('/listings/' + id, z.undefined(), { method: 'DELETE' }); navigate('mis-publicaciones'); })}/>}
    {report && <Modal title="Cuidemos la comunidad" onClose={() => setReport(false)}><p className="subtle">Elige por qué quieres reportar esta publicación. El reporte es privado y no retira la publicación automáticamente.</p><form onSubmit={reportSubmit}><label>Motivo<select value={reason} onChange={e => setReason(e.target.value)} disabled={reportTask.busy}>{REPORT_REASONS.map(value => <option key={value} value={value}>{labels[value]}</option>)}</select></label><Feedback error={reportTask.error}/><div className="actions"><button className="button secondary" type="button" onClick={() => setReport(false)} disabled={reportTask.busy}>Cancelar</button><button className="button" disabled={reportTask.busy}>{reportTask.busy ? 'Enviando…' : 'Enviar reporte'}</button></div></form></Modal>}
  </>;
}
