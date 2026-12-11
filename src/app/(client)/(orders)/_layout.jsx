import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/shared/theme/stackScreenOptions';

export const unstable_settings = { anchor: 'orders' };

export default function Layout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="orders" options={{ title: 'Pedidos' }} />
      <Stack.Screen name="history" options={{ title: 'Mis pedidos' }} />
    </Stack>
  );
}
