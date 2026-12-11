import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/shared/theme/stackScreenOptions';

export const unstable_settings = { anchor: 'home' };

export default function Layout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="home" options={{ title: 'Inicio' }} />
      <Stack.Screen name="scan-table" options={{ title: 'Pedir en mesa' }} />
      <Stack.Screen name="table-status" options={{ title: 'Tu mesa' }} />
    </Stack>
  );
}
