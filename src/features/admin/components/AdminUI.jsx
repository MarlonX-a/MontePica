import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Search as SearchIcon, X } from 'lucide-react-native';
import { isValidEmail } from '@/shared/validators/emailValidator';
import palette from '@/shared/theme/palette.json';
import { tones } from '@/shared/theme/tones';

function getKeyboardType(field) {
  if (field.numeric) return 'decimal-pad';
  if (field.key === 'email') return 'email-address';
  return 'default';
}

export function Button({ children, onPress, secondary = false, disabled = false, selected, Icon }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={typeof children === 'string' ? children : undefined}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-11 items-center justify-center rounded-xl px-4 py-3 active:opacity-70 ${disabled ? 'opacity-50' : ''} ${secondary ? 'bg-mp-sand' : 'bg-mp-green'}`}
    >
      <View className="flex-row items-center justify-center gap-2">
        {Icon ? <Icon size={16} color={secondary ? palette.green : palette.white} /> : null}
        <Text
          className={`text-xs font-semibold ${secondary ? 'text-mp-green' : 'text-white'}`}
        >
          {children}
        </Text>
      </View>
    </Pressable>
  );
}

export function Badge({ children, tone = 'success' }) {
  const colors = tones[tone] ?? tones.neutral;
  return (
    <View
      className="self-start rounded-full px-2 py-1"
      style={{
        backgroundColor: colors.background,
        borderColor: colors.border,
        borderWidth: colors.border ? 1 : 0,
      }}
    >
      <Text className="text-xs font-medium" style={{ color: colors.text }}>
        {children}
      </Text>
    </View>
  );
}

export function Chips({ items, value, onChange }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="mb-3 flex-grow-0"
      contentContainerStyle={{ alignItems: 'center', paddingVertical: 2 }}
    >
      {items.map((item) => {
        const key = typeof item === 'string' ? item : item.value;
        const label = typeof item === 'string' ? item : item.label;
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: value === key }}
            onPress={() => onChange(key)}
            className={`mr-2 rounded-full px-3 py-2 ${value === key ? 'bg-mp-forest' : 'bg-mp-sand'}`}
          >
            <Text
              className={`text-xs ${value === key ? 'font-semibold text-white' : 'text-mp-muted'}`}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Search({ value, onChange, placeholder }) {
  return (
    <View className="mb-3 h-12 flex-row items-center rounded-xl border border-mp-line bg-white px-3">
      <View className="mr-2">
        <SearchIcon size={18} color={palette.muted} />
      </View>
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={palette.muted}
        returnKeyType="search"
        className="flex-1 py-3 text-xs text-mp-forest"
      />
    </View>
  );
}

export function Empty({ children }) {
  return (
    <View className="mb-3 items-center rounded-2xl bg-white px-5 py-10">
      <Text className="text-sm font-semibold text-mp-ink">
        No encontramos resultados
      </Text>
      <Text className="mt-1 text-center text-xs text-mp-muted">
        {children}
      </Text>
    </View>
  );
}

export function Stats({ items, horizontal = false }) {
  const cards = items.map(({ label, value, note, tone, Icon }, index) => {
    const gridWidth = index === items.length - 1 && items.length % 2 === 1 ? 'w-full' : 'w-1/2';
    return (
        <View
          key={label}
          className={`px-1 pb-2 ${horizontal ? 'w-48 shrink-0' : gridWidth}`}
        >
          <View className={`${horizontal ? 'min-h-32' : ''} flex-1 rounded-2xl bg-white p-3`}>
            <View className="mb-2 flex-row items-center justify-between gap-2">
              <Text className="flex-1 text-xs text-mp-muted">{label}</Text>
              <View
                className="h-8 w-8 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: tones[tone].background,
                  borderColor: tones[tone].border,
                  borderWidth: tones[tone].border ? 1 : 0,
                }}
              >
                <Icon size={18} color={tones[tone].text} strokeWidth={1.75} />
              </View>
            </View>
            <Text className="text-2xl font-bold text-mp-forest">{value}</Text>
            {note ? <Text className="mt-1 text-xs text-mp-muted">{note}</Text> : null}
          </View>
        </View>
    );
  });
  if (horizontal) return <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3 flex-grow-0" contentContainerStyle={{ alignItems: 'stretch' }}>{cards}</ScrollView>;
  return <View className="-mx-1 mb-3 flex-row flex-wrap">{cards}</View>;
}

export function ToggleFilter({ checked, label, onPress }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={onPress}
      className="mb-3 min-h-11 flex-row items-center gap-2"
    >
      <View
        className={`h-5 w-5 items-center justify-center rounded border ${checked ? 'border-mp-green bg-mp-green' : 'border-mp-line bg-white'}`}
      >
        {checked ? <Check size={12} color={palette.white} strokeWidth={3} /> : null}
      </View>
      <Text className="text-xs text-mp-muted">{label}</Text>
    </Pressable>
  );
}

function ToggleField({ field, value, onChange }) {
  return (
    <View className="mb-4 rounded-xl border border-mp-line bg-white p-4">
      <View className="min-h-11 flex-row items-center justify-between gap-3">
        <Text className="flex-1 text-base text-mp-forest">{field.label}</Text>
        <Switch
          accessibilityLabel={field.label}
          accessibilityHint={field.hint}
          value={Boolean(value)}
          onValueChange={onChange}
          trackColor={{ false: palette.line, true: palette.green }}
          thumbColor={palette.white}
        />
      </View>
      {field.hint ? <Text className="mt-1 text-sm text-mp-muted">{field.hint}</Text> : null}
    </View>
  );
}

export function Editor({
  title,
  fields,
  initial,
  onSave,
  onClose,
  children,
  saveHint = 'Los cambios se guardan solo durante esta demostración.',
}) {
  const [values, setValues] = useState(initial || {});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function change(key, value) {
    setError('');
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    if (saving) return;
    const cleaned = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [
        key,
        typeof value === 'string' ? value.trim() : value,
      ]),
    );
    if (
      fields.some(
        (field) => field.required && !String(cleaned[field.key] ?? '').trim(),
      )
    ) {
      setError('Completa los campos obligatorios.');
      return;
    }
    if (
      fields.some(
        (field) =>
          field.numeric &&
          (!Number.isFinite(Number(cleaned[field.key])) ||
            Number(cleaned[field.key]) < (field.min || 0) ||
            (field.integer && !Number.isInteger(Number(cleaned[field.key])))),
      )
    ) {
      setError('Revisa los números: ingresa valores válidos.');
      return;
    }
    if (
      fields.some((field) => field.key === 'email') &&
      !isValidEmail(cleaned.email || '')
    ) {
      setError('Ingresa un correo válido.');
      return;
    }
    setSaving(true);
    try {
      const result = await onSave?.(cleaned);
      if (typeof result === 'string') setError(result);
    } catch {
      setError('No se pudo guardar. Inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-black/40">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 justify-center px-5 py-4"
        >
          <View
            className="max-h-[90%] w-full max-w-[460px] self-center rounded-3xl bg-mp-cream p-5"
            accessibilityViewIsModal
          >
            <View className="mb-4 flex-row items-center justify-between gap-3">
              <Text
                accessibilityRole="header"
                className="flex-1 text-lg font-bold text-mp-forest"
              >
                {title}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar ventana"
                onPress={onClose}
                className="h-11 w-11 items-center justify-center rounded-full bg-white"
              >
                <X size={22} color={palette.green} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              {fields.map((field) => field.toggle ? (
                <ToggleField key={field.key} field={field} value={values[field.key]} onChange={(value) => change(field.key, value)} />
              ) : (
                <View key={field.key} className="mb-4">
                  <Text className="mb-2 text-xs text-mp-ink">
                    {field.label}
                    {field.required ? ' *' : ''}
                  </Text>
                  {field.options ? (
                    <Chips
                      items={field.options}
                      value={values[field.key]}
                      onChange={(value) => change(field.key, value)}
                    />
                  ) : (
                    <TextInput
                      accessibilityLabel={field.label}
                      value={String(values[field.key] ?? '')}
                      onChangeText={(value) => change(field.key, value)}
                      keyboardType={getKeyboardType(field)}
                      secureTextEntry={field.secureTextEntry}
                      autoCapitalize={
                        field.key === 'email' || field.secureTextEntry
                          ? 'none'
                          : 'sentences'
                      }
                      className="min-h-12 rounded-xl border border-mp-line bg-white px-4 py-3 text-sm text-mp-forest"
                    />
                  )}
                </View>
              ))}
              {children}
              {error ? (
                <Text
                  accessibilityRole="alert"
                  className="mb-3 text-xs text-mp-green"
                >
                  {error}
                </Text>
              ) : null}
              {onSave ? (
                <Button onPress={save}>
                  {saving ? 'Guardando…' : 'Guardar cambios'}
                </Button>
              ) : null}
              <Text className="mt-3 text-center text-xs text-mp-muted">
                {saveHint}
              </Text>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
