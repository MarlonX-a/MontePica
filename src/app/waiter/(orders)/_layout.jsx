import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/shared/theme/stackScreenOptions';

export const unstable_settings = { anchor: 'index' };

export default function Layout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: 'Pedidos' }} />
    </Stack>
  );
}
