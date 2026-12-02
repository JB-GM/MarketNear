import { StyleSheet } from 'react-native';
import type { Palette } from './theme';
export const createStyles = (colors: Palette) => StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 16, paddingBottom: 36, flexGrow: 1 },
  title: { fontSize: 27, lineHeight: 34, fontWeight: '800', letterSpacing: -.6, color: colors.ink },
  sub: { fontSize: 15, lineHeight: 23, color: colors.muted },
  label: { color: colors.ink, fontWeight: '600', fontSize: 16, lineHeight: 23 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 26, padding: 20, gap: 12, elevation: 2, shadowColor: '#112744', shadowOffset: { width: 0, height: 3 }, shadowOpacity: .06, shadowRadius: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  input: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, minHeight: 54, borderRadius: 16, paddingHorizontal: 15, paddingVertical: 13, color: colors.ink, fontSize: 16 },
  button: { backgroundColor: colors.blue, minHeight: 50, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 20, justifyContent: 'center', alignItems: 'center' },
  secondary: { backgroundColor: colors.tonal },
  buttonText: { fontSize: 15, fontWeight: '700', color: colors.onPrimary, textAlign: 'center' },
  error: { borderRadius: 14, padding: 14, color: colors.error, backgroundColor: colors.errorSurface, fontSize: 14, lineHeight: 21 },
  image: { width: '100%', height: 210, borderRadius: 18, backgroundColor: colors.tonal },
  badge: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: colors.tonal, color: colors.blue, fontSize: 12, fontWeight: '700' },
});
