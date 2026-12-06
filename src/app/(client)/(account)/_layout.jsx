import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/shared/theme/stackScreenOptions';

export const unstable_settings = { anchor: 'account' };

export default function Layout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="account" options={{ title: 'Cuenta' }} />
      <Stack.Screen name="rewards" options={{ title: 'Mis puntos' }} />
    </Stack>
  );
}
