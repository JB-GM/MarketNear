import { useTheme } from './theme';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, type TextInputProps } from 'react-native';

export function Button({ title, onPress, disabled, secondary }: { title: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) {
  const { colors, styles } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, secondary && styles.secondary, { opacity: disabled ? .48 : pressed ? .75 : 1 }]}>
    <Text style={[styles.buttonText, secondary && { color: colors.blue }]}>{title}</Text>
  </Pressable>;
}
export function Field({ label, helper, ...props }: TextInputProps & { label: string; helper?: string }) {
  const { colors, styles } = useTheme();
  const [focused, setFocused] = useState(false);
  return <View style={{ gap: 7 }}><Text style={styles.label}>{label}</Text><TextInput {...props}
    onFocus={event => { setFocused(true); props.onFocus?.(event); }} onBlur={event => { setFocused(false); props.onBlur?.(event); }}
    accessibilityLabel={label} accessibilityHint={helper} selectionColor={colors.blue} placeholderTextColor={colors.muted}
    style={[styles.input, focused && { borderColor: colors.blue, borderWidth: 2 }, props.editable === false && { opacity: .65 }, props.style]}/>
    {!!helper && <Text style={[styles.sub, { fontSize: 12 }]}>{helper}</Text>}</View>;
}
export function PasswordField(props: TextInputProps & { label: string; helper?: string }) {
  const { colors, styles } = useTheme();
  const [visible, setVisible] = useState(false);
  return <View style={{ gap: 3 }}><Field {...props} secureTextEntry={!visible} style={[{ paddingRight: 80 }, props.style]}/>
    <Pressable accessibilityRole="button" accessibilityLabel={(visible ? 'Ocultar ' : 'Mostrar ') + props.label.toLowerCase()}
      disabled={props.editable === false} onPress={() => setVisible(value => !value)} style={{ alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
      <Text style={{ color: colors.blue, fontWeight: '700' }}>{visible ? 'Ocultar' : 'Mostrar'}</Text>
    </Pressable></View>;
}
export function Notice({ text, success = false }: { text?: string; success?: boolean }) {
  const { colors, styles } = useTheme();
  return text ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.error, success && { backgroundColor: colors.successSurface, color: colors.success }]}>{text}</Text> : null;
}
export function Screen({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  const { colors, styles } = useTheme();
  return <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={{ gap: 6, marginBottom: 4 }}><Text accessibilityRole="header" style={styles.title}>{title}</Text>
      {subtitle && <Text style={styles.sub}>{subtitle}</Text>}</View>{children}
    </ScrollView></KeyboardAvoidingView>;
}
export function Loading() {
  const { colors, styles } = useTheme(); return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 }}><ActivityIndicator accessibilityLabel="Cargando" color={colors.blue} size="large"/><Text style={styles.sub}>Un momento…</Text></View>; }
export function EmptyState({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  const { colors, styles } = useTheme();
  return <View style={[styles.card, { paddingVertical: 30, gap: 12 }]}><Text style={[styles.title, { fontSize: 21 }]}>{title}</Text><Text style={styles.sub}>{text}</Text>{children}</View>;
}
export function Choice({ label, choices, value, onChange, disabled = false }: { label: string; choices: readonly { value: string; label: string }[]; value: string; onChange: (value: string) => void; disabled?: boolean }) {
  const { colors, styles } = useTheme();
  return <View style={{ gap: 9 }}><Text style={styles.label}>{label}</Text><View style={styles.row}>{choices.map(option =>
    <Pressable key={option.value} accessibilityRole="radio" accessibilityLabel={option.label} accessibilityState={{ checked: value === option.value, disabled }} disabled={disabled} onPress={() => onChange(option.value)}
      style={[{ minHeight: 46, justifyContent: 'center', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1, borderColor: value === option.value ? colors.blue : colors.line, backgroundColor: value === option.value ? colors.tonal : colors.surface, opacity: disabled ? .5 : 1 }]}>
      <Text style={{ color: value === option.value ? colors.blue : colors.muted, fontWeight: value === option.value ? '700' : '500' }}>{option.label}</Text>
    </Pressable>
  )}</View></View>;
}
