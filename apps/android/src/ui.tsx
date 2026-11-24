import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import type { ReactNode } from 'react';

export const colors = { background: '#f3f8ff', surface: '#fff', tonal: '#e3efff', blue: '#185da3', ink: '#172c43', muted: '#4f647c', line: '#a2b5ca', error: '#922e30' };
export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, gap: 14, paddingBottom: 30 },
  title: { fontSize: 27, fontWeight: '700', color: colors.ink },
  sub: { fontSize: 15, lineHeight: 22, color: colors.muted },
  label: { color: colors.ink, fontWeight: '600', fontSize: 15 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: '#d8e5f4', borderRadius: 20, padding: 16, gap: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  input: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, minHeight: 50, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 10, color: colors.ink, fontSize: 16 },
  button: { backgroundColor: colors.blue, minHeight: 48, borderRadius: 28, paddingVertical: 12, paddingHorizontal: 18, justifyContent: 'center', alignItems: 'center' },
  secondary: { backgroundColor: colors.tonal },
  buttonText: { fontSize: 15, fontWeight: '700', color: '#fff', textAlign: 'center' },
  error: { borderRadius: 12, padding: 12, color: colors.error, backgroundColor: '#ffebea', fontSize: 14 },
  image: { width: '100%', height: 170, borderRadius: 14, backgroundColor: colors.tonal },
});

export function Button({ title, onPress, disabled, secondary }: { title: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, secondary && styles.secondary, { opacity: disabled ? .52 : pressed ? .78 : 1 }]}>
    <Text style={[styles.buttonText, secondary && { color: colors.blue }]}>{title}</Text>
  </Pressable>;
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <View style={{ gap: 5 }}><Text style={styles.label}>{label}</Text><TextInput {...props}
    accessibilityLabel={label} placeholderTextColor={colors.muted} style={[styles.input, props.style]}/></View>;
}
export function Notice({ text }: { text?: string }) {
  return text ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{text}</Text> : null;
}
export function Screen({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>{title}</Text>
    {subtitle && <Text style={styles.sub}>{subtitle}</Text>}{children}
  </ScrollView>;
}
export function Loading() { return <ActivityIndicator accessibilityLabel="Cargando" color={colors.blue} style={{ margin: 20 }}/>; }
export function Choice({ label, choices, value, onChange }: { label: string; choices: readonly { value: string; label: string }[]; value: string; onChange: (value: string) => void }) {
  return <View style={{ gap: 8 }}><Text style={styles.label}>{label}</Text><View style={styles.row}>{choices.map(option =>
    <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked: value === option.value }} onPress={() => onChange(option.value)}
      style={[styles.button, value !== option.value && styles.secondary]}>
      <Text style={[styles.buttonText, value !== option.value && { color: colors.blue }]}>{option.label}</Text>
    </Pressable>
  )}</View></View>;
}
