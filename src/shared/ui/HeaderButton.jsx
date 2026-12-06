import { Pressable } from 'react-native';
import palette from '@/shared/theme/palette.json';

// Icon-only button for native headers. The system draws the glass capsule on iOS 26,
// so the button itself must not paint a border or background.
export default function HeaderButton({ Icon, label, onPress, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center"
      style={{ opacity: disabled ? 0.4 : 1 }}
    >
      <Icon size={22} color={palette.green} />
    </Pressable>
  );
}
