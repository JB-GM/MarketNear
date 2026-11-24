import { useEffect, useRef, useState, type FormEvent } from 'react';
import { z } from 'zod';
import {
  interactionsResponseSchema, interactionResponseSchema, messagesResponseSchema, messageResponseSchema,
  sendMessageSchema, createReviewSchema, reviewResponseSchema,
  type PublicInteraction, type PublicMessage,
} from '@marketnear/shared';
import { useMarket, useLoad, useTask, validated } from '../context.js';
import { ChatSync } from '../lib/chat-sync.js';
import { Confirm, Empty, Feedback, Icon, LoadError, Loading, PageHeading, formatDate } from '../components.js';
export function Chats() {
  const { api } = useMarket(); const [before, setBefore] = useState<string | null>(null), [items, setItems] = useState<PublicInteraction[]>([]);
  const load = useLoad(signal => api.request('/interactions?limit=20' + (before ? '&before=' + before : ''), interactionsResponseSchema, { signal }), [api, before]);
  useEffect(() => { if (load.data) { const page = load.data; setItems(previous => before ? [...new Map([...previous, ...page.items].map(row => [row.id, row])).values()] : page.items); } }, [load.data]);
  return <><PageHeading eyebrow="CONVERSACIONES QUE CONECTAN" title="Mis chats">Todo empieza con un hola.</PageHeading>
    {load.error ? <LoadError error={load.error} retry={load.reload}/> : <><div className="chat-list">{items.map(row => <a className="panel chat-list-row" href={'#/chat/' + row.id} key={row.id}><span className="avatar">{row.counterpart.name.slice(0, 1).toUpperCase()}</span><div><h2>{row.counterpart.name}</h2><p>{row.listingTitle}</p><small>{row.listingAvailable ? 'Conversa para acordar los detalles' : 'Publicación retirada · chat disponible'}</small></div><div className="chat-list-end"><span className={'status-pill ' + (row.status === 'completada' ? 'complete' : '')}>{row.status === 'completada' ? 'Completada' : 'Abierta'}</span><small>{formatDate(row.createdAt)}</small><Icon name="arrow"/></div></a>)}</div>
    {load.loading && <Loading/>}{!load.loading && items.length === 0 && <Empty title="Tu próximo hola está cerca" action={<a href="#/explorar" className="button">Explorar publicaciones</a>}>Cuando contactes una publicación, tu conversación aparecerá aquí.</Empty>}{!load.loading && load.data?.nextBefore && <button className="button secondary" onClick={() => setBefore(load.data!.nextBefore)}>Cargar más chats</button>}</>}
  </>;
}
export function Chat({ id }: { id: string }) {
  const { api, user } = useMarket();
  const info = useLoad(async signal => {
    let before: string | null = null;
    do {
      const page: { items: PublicInteraction[]; nextBefore: string | null } = await api.request('/interactions?limit=50' + (before ? '&before=' + before : ''), interactionsResponseSchema, { signal });
      const found = page.items.find(row => row.id === id); if (found) return found;
      before = page.nextBefore;
    } while (before);
    throw new Error('Esta conversación no está disponible para tu cuenta.');
  }, [api, id]);
  const [conversation, setConversation] = useState<PublicInteraction | null>(null);
  const [messages, setMessages] = useState<PublicMessage[]>([]), [pollError, setPollError] = useState(''), [loaded, setLoaded] = useState(false);
  const [text, setText] = useState(''), [remove, setRemove] = useState<PublicMessage | null>(null), [complete, setComplete] = useState(false);
  const sync = useRef<ChatSync | null>(null), thread = useRef<HTMLDivElement>(null), nearBottom = useRef(true);
  const send = useTask(), change = useTask();
  useEffect(() => { if (info.data) setConversation(info.data); }, [info.data]);
  const available = Boolean(info.data);
  useEffect(() => {
    if (!available) return;
    const client = new ChatSync((path, signal) => api.request(path, messagesResponseSchema, { signal }), id,
      rows => { setMessages(rows); setLoaded(true); }, setPollError);
    sync.current = client; client.start();
    return () => { client.stop(); if (sync.current === client) sync.current = null; };
  }, [api, id, available]);
  useEffect(() => { const node = thread.current; if (node && nearBottom.current) node.scrollTop = node.scrollHeight; }, [messages]);
  async function submit(e: FormEvent) {
    e.preventDefault(); await send.run(async () => {
      const body = validated(sendMessageSchema, { text }, 'Escribe entre 1 y 500 caracteres, sin caracteres de control.');
      const result = await api.request('/interactions/' + id + '/messages', messageResponseSchema, { method: 'POST', body });
      sync.current?.merge(result.message); nearBottom.current = true; setText('');
    });
  }
  if (info.loading || !conversation && !info.error) return <Loading/>;
  if (info.error || !conversation) return <LoadError error={info.error} retry={info.reload}/>;
  return <><a className="back-link" href="#/chats">← Mis chats</a><div className="conversation">
    <header className="conversation-head"><span className="avatar">{conversation.counterpart.name.slice(0, 1).toUpperCase()}</span><div><a className="counterpart" href={'#/resenas/' + conversation.counterpart.id}>{conversation.counterpart.name}</a><p>{conversation.listingAvailable ? <a href={'#/publicaciones/' + conversation.listingId}>{conversation.listingTitle}</a> : 'Publicación retirada · la conversación continúa'}</p></div><span className="status-pill">{conversation.status === 'completada' ? 'Completada' : 'Abierta'}</span>{conversation.sellerId === user.id && conversation.status === 'abierta' && <button className="button small secondary" onClick={() => setComplete(true)}>Completar interacción</button>}</header>
    <div className="chat-notice"><Icon name="leaf" size={16}/>Conversa con respeto. Comparte solo lo que te haga sentir cómodo.</div>
    <div className="message-thread" ref={thread} role="log" aria-label="Mensajes" aria-live="polite" onScroll={e => { const el = e.currentTarget; nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120; }}>
      {!loaded && !pollError && <Loading label="Cargando mensajes…"/>}{loaded && messages.length === 0 && <Empty title="Rompe el hielo con un hola">Pregunta por disponibilidad o acuerda los detalles.</Empty>}
      {messages.map(message => <article className={'message ' + (message.senderId === user.id ? 'own' : '')} key={message.id}><div className={'bubble ' + (message.deletedAt ? 'deleted' : '')}>{message.deletedAt ? 'Mensaje eliminado' : message.text}</div><div className="message-meta"><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</time>{message.senderId === user.id && !message.deletedAt && <button className="text-button" onClick={() => { change.setError(''); setRemove(message); }}>Eliminar</button>}</div></article>)}
    </div><div className="chat-feedback"><Feedback error={pollError || send.error} success={change.success}/></div>
    <form className="composer" onSubmit={submit} aria-describedby="message-help"><label className="sr-only" htmlFor="message-text">Tu mensaje</label><textarea id="message-text" rows={2} required maxLength={500} placeholder="Escribe un mensaje…" value={text} onChange={e => setText(e.target.value)} disabled={send.busy}/><button className="button" disabled={send.busy || !text.trim()} aria-label="Enviar mensaje"><Icon name="send"/><span>{send.busy ? 'Enviando…' : 'Enviar'}</span></button></form><p className="composer-help" id="message-help">{text.length}/500 · Se actualiza cada 4 segundos.</p>
  </div>{conversation.status === 'completada' && <ReviewForm interaction={conversation}/>}
    {remove && <Confirm title="¿Eliminar este mensaje?" text="El texto se retirará para ambos. La conversación y su marcador se conservarán." label="Eliminar mensaje" busy={change.busy} error={change.error} onCancel={() => setRemove(null)} onConfirm={() => void change.run(async () => { await api.request('/messages/' + remove.id, z.undefined(), { method: 'DELETE' }); setRemove(null); await sync.current?.poll(); change.setSuccess('Mensaje retirado.'); })}/>}
    {complete && <Confirm title="¿Completar la interacción?" text="Ambos podrán dejar una reseña. El chat seguirá disponible. Esta acción no cierra la publicación y no puede revertirse." label="Completar interacción" busy={change.busy} error={change.error} onCancel={() => setComplete(false)} onConfirm={() => void change.run(async () => { const result = await api.request('/interactions/' + id + '/complete', interactionResponseSchema, { method: 'PATCH' }); setConversation(result.interaction); setComplete(false); change.setSuccess('Interacción completada. Ya pueden compartir una reseña.'); })}/>}
  </>;
}
function ReviewForm({ interaction }: { interaction: PublicInteraction }) {
  const { api } = useMarket(); const task = useTask(); const [rating, setRating] = useState('5'), [comment, setComment] = useState(''), [done, setDone] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); await task.run(async () => {
      const body = validated(createReviewSchema, { rating: Number(rating), comment }, 'Elige una calificación de 1 a 5 y un comentario de hasta 300 caracteres.');
      await api.request('/interactions/' + interaction.id + '/reviews', reviewResponseSchema, { method: 'POST', body });
      setDone(true); task.setSuccess('Tu reseña está guardada. Gracias por compartir tu experiencia.');
    });
  }
  return <section className="panel review-form"><div><span className="eyebrow">UNA BUENA EXPERIENCIA CUENTA</span><h2>¿Cómo fue conectar con {interaction.counterpart.name}?</h2><p className="subtle">Una reseña por participante. Después de guardarla no se puede editar.</p></div>{done ? <Feedback success={task.success}/> : <form onSubmit={submit}><div className="form-row"><label>Calificación<select value={rating} onChange={e => setRating(e.target.value)} disabled={task.busy}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} de 5 estrellas</option>)}</select></label><label>Comentario (opcional)<textarea rows={2} maxLength={300} value={comment} onChange={e => setComment(e.target.value)} disabled={task.busy}/></label></div><Feedback error={task.error}/><button className="button secondary" disabled={task.busy}>{task.busy ? 'Guardando…' : 'Guardar reseña'}</button></form>}<a className="text-button" href={'#/resenas/' + interaction.counterpart.id}>Ver reseñas de {interaction.counterpart.name}</a></section>;
}
