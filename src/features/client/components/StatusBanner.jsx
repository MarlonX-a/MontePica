import { Pressable, Text } from 'react-native';
import { BellRing } from 'lucide-react-native';
import palette from '@/shared/theme/palette.json';

// Announces a status change while the screen is open; tapping it closes it.
export default function StatusBanner({ message, onDismiss }) {
  if (!message) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${message} Toca para cerrar.`}
      onPress={onDismiss}
      className="mb-4 min-h-12 flex-row items-center rounded-2xl bg-mp-forest px-4 py-3"
    >
      <BellRing size={20} color={palette.white} />
      <Text className="ml-3 flex-1 text-base font-bold text-white">
        {message}
      </Text>
    </Pressable>
  );
}
