import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { Plus } from 'lucide-react-native';
import HeaderButton from '@/shared/ui/HeaderButton';

export default function AdminShell({
  title,
  subtitle,
  onAdd,
  addLabel,
  showAdd = true,
  headerAction,
  children,
}) {
  // One icon button per header: "add" wins; otherwise a screen may pass its own action (e.g. refresh).
  const action = showAdd && onAdd ? { Icon: Plus, label: addLabel, onPress: onAdd } : headerAction;
  const headerRight = action ? () => <HeaderButton {...action} /> : undefined;

  return (
    <SafeAreaView edges={['left', 'right']} className="flex-1 bg-mp-cream">
      <Stack.Screen options={{ title, headerRight }} />
      <View className="w-full max-w-[620px] flex-1 self-center">
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: 24,
          }}
        >
          {subtitle ? <Text className="mb-4 text-xs text-mp-muted">{subtitle}</Text> : null}
          {children}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
