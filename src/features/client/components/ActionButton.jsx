import { ActivityIndicator, Pressable, Text } from 'react-native';
import palette from '@/shared/theme/palette.json';

const VARIANTS = {
  primary: { box: 'bg-mp-green', text: 'text-white', spinner: palette.white },
  secondary: {
    box: 'border border-mp-line bg-white',
    text: 'text-mp-forest',
    spinner: palette.green,
  },
  danger: {
    box: 'border border-mp-red bg-white',
    text: 'text-mp-red',
    spinner: palette.red,
  },
  quiet: { box: '', text: 'text-mp-green', spinner: palette.green },
};

// One button style for the client flows: 48 px tall, label always visible, busy state announced.
export default function ActionButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  busy = false,
  accessibilityLabel,
  className = '',
}) {
  const style = VARIANTS[variant];
  const inactive = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      className={`min-h-12 flex-row items-center justify-center rounded-2xl px-4 ${style.box} ${inactive ? 'opacity-60' : 'active:opacity-80'} ${className}`}
    >
      {busy ? (
        <ActivityIndicator color={style.spinner} className="mr-2" />
      ) : null}
      <Text className={`text-base font-bold ${style.text}`}>{label}</Text>
    </Pressable>
  );
}
