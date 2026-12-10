import Constants from 'expo-constants';
import { Linking, Text, View } from 'react-native';
import { Button, Choice, Notice, Screen } from './ui';
import { BrandMark } from './brand';
import { openLegal } from './legal';
import { useTheme, type ThemePreference } from './theme';

export function Settings({ back, configureServer }: { back: () => void; configureServer?: () => void }) {
  const { colors, styles, preference, setPreference, error } = useTheme();
  return <Screen title="Hazlo a tu manera" subtitle="Tu espacio, tu estilo. Ajustes para sentirte en casa.">
    <Button title="Volver" secondary onPress={back}/>
    <View style={styles.card}><Text style={styles.label}>Apariencia</Text><Text style={styles.sub}>Elige tu tema. Lo recordaremos en este dispositivo.</Text>
      <Choice label="Tema de la aplicación" choices={[{ value: 'system', label: 'Automático' }, { value: 'light', label: 'Claro' }, { value: 'dark', label: 'Oscuro' }]} value={preference} onChange={value => setPreference(value as ThemePreference)}/><Notice text={error}/>
    </View>
    <View style={[styles.card, { backgroundColor: colors.tonal }]}><Text style={styles.badge}>CRECE CON TU COMUNIDAD</Text><Text style={styles.title}>Más visibilidad, nuevas oportunidades.</Text><Text style={styles.sub}>Estamos preparando opciones para impulsar lo que publicas.</Text></View>
    {[{ name: 'Gratis', text: 'Explora, publica y conversa con tu comunidad.', status: 'Disponible' }, { name: 'Impulso', text: 'Destaca publicaciones y llega a más personas de tu zona.', status: 'Próximamente' }, { name: 'Negocio', text: 'Más espacios de promoción para los comercios de tu comunidad.', status: 'Próximamente' }].map(plan =>
      <View key={plan.name} style={styles.card}><View style={[styles.row, { justifyContent: 'space-between' }]}><Text style={styles.label}>{plan.name}</Text><Text style={[styles.badge, plan.status === 'Próximamente' && { backgroundColor: colors.accentSurface, color: colors.accent }]}>{plan.status}</Text></View><Text style={styles.sub}>{plan.text}</Text></View>)}
    <Text style={styles.sub}>Los planes de pago todavía no están disponibles. No se realizan cobros ni se cambia el orden de las publicaciones. Precios y beneficios se anunciarán al lanzamiento.</Text>
    <View style={styles.card}><Text accessibilityRole="header" style={styles.label}>Ayuda y atención</Text>
      <Text style={styles.label}>¿No recibiste tu código?</Text><Text style={styles.sub}>Revisa spam y que el correo esté bien escrito. Espera el tiempo indicado antes de solicitar otro código.</Text>
      <Text style={styles.label}>¿Olvidaste tu contraseña?</Text><Text style={styles.sub}>Cierra sesión y elige «Olvidé mi contraseña» en el acceso.</Text>
      <Text style={styles.label}>¿Tienes un problema con un anuncio?</Text><Text style={styles.sub}>Abre la publicación y usa la opción de reportar. Para acordar una entrega, conversa directamente con quien publica.</Text>
      <Text style={styles.label}>Contacto de soporte</Text><Text style={styles.sub}>correogenenal@gmail.com</Text><Button title="Escribir a soporte" secondary onPress={() => { void Linking.openURL('mailto:correogenenal@gmail.com?subject=Soporte%20MarketNear').catch(() => {}); }}/>
    </View>
    <View style={styles.card}><Text accessibilityRole="header" style={styles.label}>Políticas</Text><Text style={styles.sub}>Conoce cómo cuidamos tus datos y las reglas para usar MarketNear.</Text><Button title="Aviso de privacidad" secondary onPress={() => openLegal('privacidad')}/><Button title="Términos y condiciones" secondary onPress={() => openLegal('terminos')}/></View>
    <View style={styles.card}><View style={styles.row}><BrandMark size={56}/><View style={{ flex: 1 }}><Text style={styles.label}>Acerca de MarketNear</Text><Text style={styles.sub}>Versión {Constants.expoConfig?.version ?? '0.3.0'} · Android</Text></View></View><Text style={styles.sub}>Un mercado local para encontrar productos y servicios, compartir oportunidades y conectar con personas de tu comunidad.</Text><Text style={styles.sub}>Tu ubicación se representa por zonas aproximadas. No compartas contraseñas ni códigos de verificación.</Text></View>
    {configureServer && <View style={styles.card}><Text style={styles.label}>Versión de pruebas</Text><Text style={styles.sub}>Conecta este dispositivo al servidor indicado por el responsable de las pruebas. Al cambiarlo se cerrará tu sesión.</Text><Button title="Servidor de pruebas" secondary onPress={configureServer}/></View>}
  </Screen>;
}
