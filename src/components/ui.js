import Ionicons from '@expo/vector-icons/Ionicons';
import { Picker } from '@react-native-picker/picker';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { colors, maxWidth, radius, space } from '../theme';

export function Button({ title, icon, onPress, variant = 'primary', busy = false, disabled = false, style }) {
  const blocked = busy || disabled;
  const color = variant === 'primary' ? colors.ink : variant === 'danger' ? colors.danger : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[variant], (pressed || blocked) && styles.dimmed, style]}
    >
      {busy ? <ActivityIndicator size="small" color={color} /> : icon && <Ionicons name={icon} size={18} color={color} />}
      <Text style={[styles.buttonText, { color }]}>{title}</Text>
    </Pressable>
  );
}

export const Card = ({ children, style }) => <View style={[styles.card, style]}>{children}</View>;

export const Title = ({ children }) => (
  <Text accessibilityRole="header" style={styles.title}>
    {children}
  </Text>
);

export const Info = ({ label, children }) => (
  <Text style={styles.info}>
    <Text style={styles.infoLabel}>{label}: </Text>
    {children || 'Não informado'}
  </Text>
);

export const Badge = ({ label, tone = 'neutral' }) => (
  <Text style={[styles.badge, { color: colors[tone], borderColor: colors[tone] }]}>{label}</Text>
);

export const Row = ({ children }) => <View style={styles.row}>{children}</View>;

export const Divider = () => <View style={styles.divider} />;

export function Field({ label, hint, error, multiline, style, ...props }) {
  return (
    <View style={[styles.field, style]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        multiline={multiline}
        style={[styles.input, multiline && styles.multiline, error && styles.inputError]}
        {...props}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

/** `options`: [{ label, value }] with string values. */
export function Select({ label, value, onChange, options, placeholder = 'Selecione' }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.pickerBox}>
        <Picker accessibilityLabel={label} selectedValue={value} onValueChange={(next) => onChange(String(next))} style={styles.picker}>
          <Picker.Item label={placeholder} value="" />
          {options.map((option) => (
            <Picker.Item key={option.value} label={option.label} value={option.value} />
          ))}
        </Picker>
      </View>
    </View>
  );
}

export function Choice({ label, value, onChange, options }) {
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={String(option.value)}
              accessibilityRole="radio"
              accessibilityLabel={`${label}: ${option.label}`}
              accessibilityState={{ checked: selected }}
              aria-checked={selected}
              onPress={() => onChange(option.value)}
              style={[styles.choice, selected && styles.choiceSelected]}
            >
              <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={18} color={colors.ink} />
              <Text style={styles.choiceText}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Expandable({ title, children, onOpen }) {
  const [open, setOpen] = useState(false);
  const toggle = () => {
    if (!open) onOpen?.();
    setOpen(!open);
  };
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open} onPress={toggle} style={styles.expander}>
        <Text style={styles.expanderText}>{title}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.ink} />
      </Pressable>
      {open && <View style={styles.expanded}>{children}</View>}
    </View>
  );
}

export function MenuItem({ title, icon, onPress }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.card, styles.menuItem, pressed && styles.dimmed]}>
      <View style={styles.menuIcon}>
        <Ionicons name={icon} size={22} color={colors.ink} />
      </View>
      <Text style={styles.menuText}>{title}</Text>
      <Ionicons name="chevron-forward" size={20} color={colors.muted} />
    </Pressable>
  );
}

export const Note = ({ children, tone = 'muted' }) => <Text style={[styles.note, { color: colors[tone] }]}>{children}</Text>;

export const Loading = () => (
  <View style={styles.center}>
    <ActivityIndicator size="large" color={colors.ink} />
    <Note>Carregando...</Note>
  </View>
);

export const LoadError = ({ error, onRetry }) => (
  <View style={styles.center} accessibilityRole="alert">
    <Note tone="danger">{error.message}</Note>
    <Button title="Tentar de novo" icon="refresh" variant="secondary" onPress={onRetry} />
  </View>
);

/** Scrollable screen for forms and menus. */
export const Screen = ({ children }) => (
  <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView style={styles.fill} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  </KeyboardAvoidingView>
);

/** List with loading, error, empty and pull-to-refresh states. `source` comes from useLoad. */
export function ListScreen({ source, keyOf, renderItem, empty, header }) {
  const { data, error, loading, reload } = source;
  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return (
    <FlatList
      style={styles.fill}
      contentContainerStyle={styles.content}
      data={data}
      keyExtractor={(item, index) => String(keyOf(item) ?? index)}
      renderItem={({ item }) => renderItem(item)}
      ListHeaderComponent={
        <>
          {error && <Note tone="danger">{`${error.message} A lista pode estar desatualizada.`}</Note>}
          {header}
        </>
      }
      ListEmptyComponent={<Note>{empty}</Note>}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} />}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth, alignSelf: 'center', paddingBottom: space.xl * 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xl, backgroundColor: colors.background },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius, padding: space.lg, gap: space.sm },
  title: { fontSize: 17, fontWeight: '700', color: colors.ink },
  info: { fontSize: 15, lineHeight: 21, color: colors.ink },
  infoLabel: { color: colors.muted },
  badge: { alignSelf: 'flex-start', fontSize: 13, fontWeight: '600', borderWidth: 1, borderRadius: 6, paddingHorizontal: space.sm, paddingVertical: 2 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: space.xs },
  button: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, borderRadius: radius, borderWidth: 1, paddingHorizontal: space.lg, paddingVertical: space.sm },
  primary: { backgroundColor: colors.brand, borderColor: colors.brand },
  secondary: { backgroundColor: colors.surface, borderColor: colors.ink },
  danger: { backgroundColor: colors.surface, borderColor: colors.danger },
  dimmed: { opacity: 0.6 },
  buttonText: { fontSize: 15, fontWeight: '600' },
  field: { gap: space.xs },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink },
  input: { minHeight: 48, fontSize: 16, color: colors.ink, backgroundColor: colors.surface, borderColor: '#8B9099', borderWidth: 1, borderRadius: radius, paddingHorizontal: space.md, paddingVertical: space.sm },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  inputError: { borderColor: colors.danger },
  error: { fontSize: 13, color: colors.danger },
  hint: { fontSize: 13, color: colors.muted },
  pickerBox: { backgroundColor: colors.surface, borderColor: '#8B9099', borderWidth: 1, borderRadius: radius, overflow: 'hidden' },
  picker: { minHeight: 48, fontSize: 16, color: colors.ink, backgroundColor: colors.surface, borderWidth: 0, paddingHorizontal: space.sm },
  choice: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.sm, borderColor: '#8B9099', borderWidth: 1, borderRadius: radius, paddingHorizontal: space.md, backgroundColor: colors.surface },
  choiceSelected: { borderColor: colors.ink, backgroundColor: '#FDF3CB' },
  choiceText: { fontSize: 15, color: colors.ink },
  expander: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopColor: colors.border, borderTopWidth: 1 },
  expanderText: { fontSize: 15, fontWeight: '600', color: colors.ink },
  expanded: { gap: space.md, paddingTop: space.xs },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  menuIcon: { width: 40, height: 40, borderRadius: radius, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brand },
  menuText: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.ink },
  note: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
