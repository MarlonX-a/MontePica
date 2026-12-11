import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import palette from '@/shared/theme/palette.json';

export default function AccountRow({ label, icon: Icon, onPress, destructive = false, last = false, badge }) {
  const color = destructive ? palette.red : palette.green;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge} pendientes` : label}
      onPress={onPress}
      className={`min-h-12 flex-row items-center px-4 active:bg-mp-sand ${last ? '' : 'border-b border-mp-line'}`}
    >
      <View className="mr-3 h-8 w-8 items-center justify-center">
        <Icon size={20} color={color} />
      </View>
      <Text className={`flex-1 py-3 text-base ${destructive ? 'text-mp-red' : 'text-mp-forest'}`}>{label}</Text>
      {badge ? (
        <View className="mr-2 min-w-6 items-center rounded-full bg-mp-red px-2 py-0.5">
          <Text className="text-xs font-bold text-white">{badge}</Text>
        </View>
      ) : null}
      {destructive ? null : <ChevronRight size={18} color={palette.muted} />}
    </Pressable>
  );
}

export function AccountSection({ title, children }) {
  return (
    <View className="mt-6">
      {title ? (
        <Text accessibilityRole="header" className="mb-2 px-2 text-xs font-bold uppercase text-mp-muted">
          {title}
        </Text>
      ) : null}
      <View className="overflow-hidden rounded-2xl border border-mp-line bg-white">{children}</View>
    </View>
  );
}
