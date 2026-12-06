import { Pressable, Text, View } from 'react-native';
import { orderStatusTones, tones } from '@/shared/theme/tones';

export function StatusBadge({ status, label }) {
  const colors = tones[orderStatusTones[status] || 'warning'];
  return (
    <View className="self-start rounded-full px-2 py-1" style={{ backgroundColor: colors.background }}>
      <Text className="text-xs font-semibold" style={{ color: colors.text }}>
        {label}
      </Text>
    </View>
  );
}

export function ActionButton({ label, onPress, secondary = false, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-11 items-center justify-center rounded-xl px-4 py-3 ${secondary ? 'border border-mp-line bg-white' : 'bg-mp-green'} ${disabled ? 'opacity-50' : ''}`}
    >
      <Text className={`text-xs font-bold ${secondary ? 'text-mp-forest' : 'text-white'}`}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Notice({ children, error = false }) {
  if (!children) return null;
  const tone = tones[error ? 'danger' : 'warning'];
  return (
    <View className="mb-3 rounded-xl px-3 py-3" style={{ backgroundColor: tone.background }}>
      <Text className="text-xs" style={{ color: tone.text }}>{children}</Text>
    </View>
  );
}
