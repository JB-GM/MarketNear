import { useTheme } from './theme';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, Text, View } from 'react-native';
import { z } from 'zod';
import {
  CHAT_POLL_INTERVAL_MS, interactionsResponseSchema, messageResponseSchema, messagesResponseSchema, sendMessageSchema,
  interactionResponseSchema, createReviewSchema, reviewResponseSchema,
  type PublicInteraction, type PublicMessage, type PublicUser,
} from '@marketnear/shared';
import { ApiError, type Api, validated } from './api';
import { useResource, useTask } from './hooks';
import { mergeMessages } from './messages';
import { confirmAction } from './Catalog';
import { Button, Choice, EmptyState, Field, Loading, Notice, Screen} from './ui';

export function Chats({ api, open }: { api: Api; open: (row: PublicInteraction) => void }) {
  const { colors, styles } = useTheme();
  const resource = useResource(useCallback(signal => api.request('/interactions?limit=20', interactionsResponseSchema, { signal }), [api]));
  const [items, setItems] = useState<PublicInteraction[]>([]);
  const [before, setBefore] = useState<string | null>(null);
  const more = useTask();
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; }, []);
  const refresh = () => { generation.current++; resource.reload(); };
  useEffect(() => { if (resource.data) { setItems(resource.data.items); setBefore(resource.data.nextBefore); } }, [resource.data]);
  return <View style={styles.root}>
    <Text accessibilityRole="header" style={[styles.title, { padding: 16 }]}>Tus conversaciones</Text>
    {resource.loading ? <Loading/> : !resource.data ? <View style={styles.content}>
      <Notice text={resource.error}/><Button title="Reintentar" onPress={refresh}/>
    </View> : <FlatList data={items} keyExtractor={row => row.id} contentContainerStyle={styles.content}
      refreshing={resource.refreshing} onRefresh={refresh} ListHeaderComponent={<Notice text={resource.error}/>}
      ListEmptyComponent={<EmptyState title="Aquí empieza una conversación" text="Cuando contactes a alguien desde una publicación, su conversación aparecerá aquí."/>}
      ListFooterComponent={<View style={{ gap: 8 }}><Notice text={more.error}/>{before && <Button title="Cargar más" secondary disabled={more.busy || resource.refreshing} onPress={() => void more.run(async () => {
        const currentGeneration = generation.current;
        const next = await api.request('/interactions?limit=20&before=' + encodeURIComponent(before), interactionsResponseSchema);
        if (currentGeneration !== generation.current) return;
        setItems(current => [...new Map([...current, ...next.items].map(row => [row.id, row])).values()]);
        setBefore(next.nextBefore);
      })}/>}</View>}
      renderItem={({ item }) => <Pressable accessibilityRole="button" style={styles.card} onPress={() => open(item)}>
        <Text style={styles.label}>{item.counterpart.name}</Text><Text style={styles.sub}>{item.listingTitle}</Text><Text style={styles.badge}>{item.status === 'completada' ? 'Completada' : 'En conversación'}</Text>
      </Pressable>}/>}
  </View>;
}

export function Thread({ api, user, interaction }: { api: Api; user: PublicUser; interaction: PublicInteraction }) {
  const { colors, styles } = useTheme();
  const [rows, setRows] = useState<PublicMessage[]>([]);
  const [firstLoad, setFirstLoad] = useState(true);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const task = useTask();
  const [currentInteraction, setCurrentInteraction] = useState(interaction);
  const [pollVersion, setPollVersion] = useState(0), [reviewOpen, setReviewOpen] = useState(false), [reviewSaved, setReviewSaved] = useState(false);
  const [rating, setRating] = useState('5'), [comment, setComment] = useState('');
  const path = '/interactions/' + interaction.id + '/messages';
  useEffect(() => {
    let after: string | null = null;
    let epoch: string | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let live: AbortController | undefined;
    let failures = 0;
    function pause() {
      clearTimeout(timer); live?.abort(); live = undefined;
    }
    async function poll(controller: AbortController) {
      let delay = CHAT_POLL_INTERVAL_MS;
      try {
        let hasMore = false;
        let pages = 0;
        do {
          const query = '?limit=100' + (after ? '&after=' + encodeURIComponent(after) : '') + (epoch ? '&epoch=' + encodeURIComponent(epoch) : '');
          const page = await api.request(path + query, messagesResponseSchema, { signal: controller.signal });
          if (controller.signal.aborted) return;
          after = page.nextAfter; epoch = page.epoch; hasMore = page.hasMore;
          setRows(previous => mergeMessages(previous, page.messages, page.reset));
          setFirstLoad(false);
        } while (hasMore && ++pages < 4);
        failures = 0; setError('');
      } catch (e) {
        if (controller.signal.aborted) return;
        delay = Math.max(Math.min(30_000, 4_000 * (2 ** Math.min(++failures, 3))), e instanceof ApiError ? e.retryAfter * 1000 : 0);
        setFirstLoad(false);
        setError(e instanceof Error ? e.message : 'No pudimos actualizar el chat.');
        if (e instanceof ApiError && (e.status === 403 || e.status === 404)) { pause(); return; }
      }
      if (!controller.signal.aborted) timer = setTimeout(() => void poll(controller), delay);
    }
    function resume() {
      if (!live) { live = new AbortController(); void poll(live); }
    }
    const sub = AppState.addEventListener('change', state => { if (state === 'active') resume(); else pause(); });
    if (AppState.currentState === 'active' || AppState.currentState == null) resume();
    return () => { sub.remove(); pause(); };
  }, [api, path, pollVersion]);
  return <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View style={{ padding: 18, gap: 7, backgroundColor: colors.surface }}><Text accessibilityRole="header" style={styles.title}>{interaction.counterpart.name}</Text><Text style={styles.sub}>{interaction.listingTitle}</Text>
      <Text style={styles.badge}>{currentInteraction.status === 'completada' ? 'Interacción completada' : 'Conversación abierta'}</Text>
      {currentInteraction.status === 'abierta' && currentInteraction.sellerId === user.id && <Button title="Completar interacción" secondary disabled={task.busy} onPress={() => void task.run(async () => {
        if (!await confirmAction('Completar interacción', 'Confirma que terminó el acuerdo. Después podrán dejar una reseña y seguir conversando.', 'Completar')) return;
        const result = await api.request('/interactions/' + interaction.id + '/complete', interactionResponseSchema, { method: 'PATCH' }); setCurrentInteraction(result.interaction);
      })}/>}
      {currentInteraction.status === 'completada' && !reviewSaved && <Button title="Dejar reseña" secondary disabled={task.busy} onPress={() => setReviewOpen(true)}/>}
      {reviewSaved && <Notice text="Tu reseña quedó guardada. Gracias por compartir tu experiencia." success/>}
    </View>
    {firstLoad ? <Loading/> : <FlatList style={{ flex: 1 }} data={rows} inverted keyExtractor={row => row.id}
      contentContainerStyle={{ padding: 12, gap: 8 }}
      ListEmptyComponent={<EmptyState title="Saluda a tu comunidad" text="Pregunta por la disponibilidad o acuerda los detalles de manera clara y respetuosa."/>}
      renderItem={({ item }) => <View style={[styles.card, {
        maxWidth: '85%', alignSelf: item.senderId === user.id ? 'flex-end' : 'flex-start',
        backgroundColor: item.senderId === user.id ? colors.tonal : colors.surface,
      }]}><Text style={[styles.sub, { color: colors.ink }]}>{item.deletedAt ? 'Mensaje retirado' : item.text}</Text>
        <Text style={{ color: colors.muted, fontSize: 11 }}>{new Date(item.createdAt).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</Text>
        {item.senderId === user.id && !item.deletedAt && <Pressable accessibilityRole="button" accessibilityLabel="Retirar este mensaje" disabled={task.busy} style={{ minHeight: 44, justifyContent: 'center' }} onPress={() => void task.run(async () => {
          if (!await confirmAction('Retirar mensaje', 'El texto se sustituirá por «Mensaje retirado» para ambos participantes.', 'Retirar')) return;
          await api.request('/messages/' + item.id, z.undefined(), { method: 'DELETE' }); setPollVersion(value => value + 1);
        })}><Text style={{ color: colors.blue, fontSize: 12, fontWeight: '600' }}>Retirar</Text></Pressable>}
      </View>}/>}
    <View style={{ padding: 12, gap: 8 }}>
      <Notice text={task.error || error}/>
      <Field label="Mensaje" placeholder="Escribe un mensaje…" value={text} onChangeText={setText} maxLength={500} multiline editable={!task.busy} helper={text.length + '/500 caracteres'}/>
      <Button title={task.busy ? 'Enviando…' : 'Enviar'} disabled={task.busy || !text.trim()} onPress={() => void task.run(async () => {
        const json = validated(sendMessageSchema, { text }, 'Escribe un mensaje válido.');
        const result = await api.request(path, messageResponseSchema, { method: 'POST', json });
        setRows(previous => mergeMessages(previous, [result.message]));
        setText('');
      })}/>
    </View>
    <Modal visible={reviewOpen} animationType="slide" onRequestClose={() => { if (!task.busy) setReviewOpen(false); }}>
      <Screen title="Comparte tu experiencia" subtitle={'Tu reseña será pública para ' + interaction.counterpart.name + '.'}>
        <Choice label="Calificación" value={rating} onChange={setRating} disabled={task.busy} choices={[1, 2, 3, 4, 5].map(value => ({ value: String(value), label: value + ' de 5' }))}/>
        <Field label="Comentario (opcional)" value={comment} onChangeText={setComment} maxLength={300} multiline editable={!task.busy}/><Notice text={task.error}/>
        <Button title={task.busy ? 'Guardando…' : 'Guardar reseña'} disabled={task.busy} onPress={() => void task.run(async () => {
          const json = validated(createReviewSchema, { rating: Number(rating), comment }, 'Elige una calificación válida y un comentario de hasta 300 caracteres.');
          await api.request('/interactions/' + interaction.id + '/reviews', reviewResponseSchema, { method: 'POST', json }); setReviewSaved(true); setReviewOpen(false);
        })}/><Button title="Cancelar" secondary disabled={task.busy} onPress={() => setReviewOpen(false)}/>
      </Screen>
    </Modal>
  </KeyboardAvoidingView>;
}
