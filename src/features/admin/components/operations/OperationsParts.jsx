import { Text, TextInput, View } from 'react-native';

export function Field({
  label,
  value,
  onChange,
  keyboardType = 'default',
  editable = true,
  placeholder,
}) {
  return (
    <View className="mb-2">
      <Text className="mb-1 text-xs font-semibold text-mp-ink">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        editable={editable}
        keyboardType={keyboardType}
        placeholder={placeholder}
        className="min-h-11 rounded-xl border border-mp-line bg-white px-3 text-xs text-mp-forest"
      />
    </View>
  );
}

export function Section({ title, children }) {
  return (
    <View className="mb-3 rounded-2xl bg-mp-sand p-4">
      <Text className="mb-3 text-base font-bold text-mp-forest">{title}</Text>
      {children}
    </View>
  );
}

export function LabelValue({ label, value }) {
  return (
    <View className="mb-2 flex-row justify-between gap-3">
      <Text className="flex-1 text-xs text-mp-muted">{label}</Text>
      <Text className="flex-1 text-right text-xs font-semibold text-mp-forest">
        {value ?? '—'}
      </Text>
    </View>
  );
}
