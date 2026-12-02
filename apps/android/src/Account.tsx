import { useTheme } from './theme';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { meResponseSchema, profileSchema, type PublicUser, type PublicZone } from '@marketnear/shared';
import { type Api, validated } from './api';
import { useTask } from './hooks';
import { Button, Choice, Field, Notice, Screen} from './ui';
import { SellerReviews } from './Reviews';

export { Login } from './PasswordLogin';

export function Profile({ api, user, zones, saved, logout, openSettings }: {
  api: Api; user: PublicUser; zones: PublicZone[]; saved: (user: PublicUser) => void; logout: () => Promise<void>; openSettings: () => void;
}) {
  const { colors, styles } = useTheme();
  const task = useTask();
  const [name, setName] = useState(user.name ?? '');
  const [zone, setZone] = useState(user.zoneId ?? '');
  const [ok, setOk] = useState(false);
  return <Screen title={user.zoneId && user.name ? 'Mi perfil' : 'Completa tu perfil'} subtitle="Tu ubicación se muestra como un rango aproximado.">
    <View style={styles.card}><Text style={styles.label}>{user.name || 'Tu cuenta de MarketNear'}</Text><Text selectable style={styles.sub}>{user.email}</Text><Text style={styles.badge}>Correo verificado</Text></View>
    <View style={styles.card}>
      <Field label="Nombre" value={name} onChangeText={setName} maxLength={80} editable={!task.busy} helper="Así te conocerán otras personas. Tu correo no se comparte."/>
      <Choice label="Zona" value={zone} choices={zones.map(z => ({ value: z.id, label: z.name }))} onChange={setZone} disabled={task.busy}/>
      <Notice text={task.error}/>
      {ok && <Notice text="Tu perfil se actualizó correctamente." success/>}
      <Button title="Guardar perfil" disabled={task.busy} onPress={() => void task.run(async () => {
        setOk(false);
        const body = validated(profileSchema, { name, zoneId: zone }, 'Escribe un nombre y elige una zona.');
        saved((await api.request('/me', meResponseSchema, { method: 'PATCH', json: body })).user);
        setOk(true);
      })}/>
    </View>
    {!!user.name && !!user.zoneId && <SellerReviews api={api} userId={user.id}/>}
    <Button title="Ajustes, planes y ayuda" secondary onPress={openSettings}/>
    <Button title="Cerrar sesión" secondary disabled={task.busy} onPress={() => void task.run(logout)}/>
  </Screen>;
}
