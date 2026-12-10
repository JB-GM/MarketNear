import { useTheme } from './theme';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { reviewsResponseSchema } from '@marketnear/shared';
import type { Api } from './api';
import { useResource } from './hooks';
import { Button, Loading, Notice} from './ui';
import { reviewCountLabel, starsLabel } from './legal';

export function SellerReviews({ api, userId }: { api: Api; userId: string }) {
  const { colors, styles } = useTheme();
  const [before, setBefore] = useState<string | null>(null);
  const path = '/users/' + userId + '/reviews?limit=10' + (before ? '&before=' + encodeURIComponent(before) : '');
  const load = useResource(useCallback(signal => api.request(path, reviewsResponseSchema, { signal }), [api, path]));
  if (load.loading) return <Loading/>;
  if (!load.data) return <View style={styles.card}><Notice text={load.error}/><Button title="Reintentar reseñas" onPress={load.reload}/></View>;
  const { summary, items, nextBefore } = load.data;
  return <View style={styles.card}><Text style={styles.label}>Reseñas recibidas</Text>{summary.count ? <Text style={styles.sub} accessibilityLabel={'Promedio ' + summary.averageRating?.toFixed(1) + ' de 5, ' + reviewCountLabel(summary.count)}><Text style={{ color: '#b19b4e', fontSize: 18 }}>{starsLabel(summary.averageRating ?? 0)}</Text>{'  ' + summary.averageRating?.toFixed(1) + ' de 5 · ' + reviewCountLabel(summary.count)}</Text> : <Text style={styles.sub}>Aún no hay reseñas.</Text>}
    {items.map(review => <View key={review.id} style={{ gap: 4, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#e1eaf4' }}><Text style={styles.label}>{review.author.name} · <Text style={{ color: '#b19b4e' }}>{starsLabel(review.rating)}</Text></Text>{!!review.comment && <Text style={styles.sub}>{review.comment}</Text>}</View>)}
    {nextBefore && <Button title="Ver más reseñas" secondary onPress={() => setBefore(nextBefore)}/>}{before && <Button title="Volver a las recientes" secondary onPress={() => setBefore(null)}/>}
  </View>;
}
