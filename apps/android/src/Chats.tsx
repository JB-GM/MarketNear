import { useCallback, useEffect, useState } from 'react';
import { AppState, FlatList, KeyboardAvoidingView, Pressable, Text, View } from 'react-native';
import {
  CHAT_POLL_INTERVAL_MS, interactionsResponseSchema, messageResponseSchema, messagesResponseSchema, sendMessageSchema,
  type PublicInteraction, type PublicMessage, type PublicUser,
} from '@marketnear/shared';
import { ApiError, type Api, validated } from './api';
import { useResource, useTask } from './hooks';
import { mergeMessages } from './messages';
import { Button, colors, Field, Loading, Notice, styles } from './ui';

export function Chats({ api, open }: { api: Api; open: (row: PublicInteraction) => void }) {
  const resource = useResource(useCallback(signal => api.request('/interactions?limit=20', interactionsResponseSchema, { signal }), [api]));
  const [items, setItems] = useState<PublicInteraction[]>([]);
  const [before, setBefore] = useState<string | null>(null);
  const more = useTask();
  useEffect(() => { if (resource.data) { setItems(resource.data.items); setBefore(resource.data.nextBefore); } }, [resource.data]);
  return <View style={styles.root}>
    <Text accessibilityRole="header" style={[styles.title, { padding: 16 }]}>Tus conversaciones</Text>
    {resource.loading ? <Loading/> : resource.error ? <View style={styles.content}>
      <Notice text={resource.error}/><Button title="Reintentar" onPress={resource.reload}/>
    </View> : <FlatList data={items} keyExtractor={row => row.id} contentContainerStyle={styles.content}
      refreshing={resource.loading} onRefresh={resource.reload}
      ListEmptyComponent={<Text style={styles.sub}>Contacta a alguien desde una publicación para empezar.</Text>}
      ListFooterComponent={<View style={{ gap: 8 }}><Notice text={more.error}/>{before && <Button title="Cargar más" secondary disabled={more.busy} onPress={() => void more.run(async () => {
        const next = await api.request('/interactions?limit=20&before=' + encodeURIComponent(before), interactionsResponseSchema);
        setItems(current => [...new Map([...current, ...next.items].map(row => [row.id, row])).values()]);
        setBefore(next.nextBefore);
      })}/>}</View>}
      renderItem={({ item }) => <Pressable accessibilityRole="button" style={styles.card} onPress={() => open(item)}>
        <Text style={styles.label}>{item.counterpart.name}</Text><Text style={styles.sub}>{item.listingTitle}</Text>
      </Pressable>}/>}
  </View>;
}

export function Thread({ api, user, interaction }: { api: Api; user: PublicUser; interaction: PublicInteraction }) {
  const [rows, setRows] = useState<PublicMessage[]>([]);
  const [firstLoad, setFirstLoad] = useState(true);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const task = useTask();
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
  }, [api, path]);
  return <KeyboardAvoidingView style={styles.root}>
    <View style={{ padding: 14 }}><Text accessibilityRole="header" style={styles.title}>{interaction.counterpart.name}</Text><Text style={styles.sub}>{interaction.listingTitle}</Text></View>
    {firstLoad ? <Loading/> : <FlatList style={{ flex: 1 }} data={rows} inverted keyExtractor={row => row.id}
      contentContainerStyle={{ padding: 12, gap: 8 }}
      ListEmptyComponent={<Text style={styles.sub}>Todavía no hay mensajes.</Text>}
      renderItem={({ item }) => <View style={[styles.card, {
        maxWidth: '85%', alignSelf: item.senderId === user.id ? 'flex-end' : 'flex-start',
        backgroundColor: item.senderId === user.id ? colors.tonal : colors.surface,
      }]}><Text style={styles.sub}>{item.deletedAt ? 'Mensaje retirado' : item.text}</Text></View>}/>}
    <View style={{ padding: 12, gap: 8 }}>
      <Notice text={task.error || error}/>
      <Field label="Mensaje" value={text} onChangeText={setText} maxLength={500} multiline editable={!task.busy}/>
      <Button title={task.busy ? 'Enviando…' : 'Enviar'} disabled={task.busy || !text.trim()} onPress={() => void task.run(async () => {
        const json = validated(sendMessageSchema, { text }, 'Escribe un mensaje válido.');
        const result = await api.request(path, messageResponseSchema, { method: 'POST', json });
        setRows(previous => mergeMessages(previous, [result.message]));
        setText('');
      })}/>
    </View>
  </KeyboardAvoidingView>;
}
