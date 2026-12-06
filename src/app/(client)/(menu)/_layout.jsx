import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/shared/theme/stackScreenOptions';

export const unstable_settings = { anchor: 'menu' };

export default function Layout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="menu" options={{ title: 'Menú' }} />
      <Stack.Screen name="product/[id]" options={{ title: 'Producto', headerLargeTitleEnabled: false }} />
    </Stack>
  );
}
