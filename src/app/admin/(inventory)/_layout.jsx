import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/shared/theme/stackScreenOptions';

export const unstable_settings = { anchor: 'inventory' };

export default function Layout() {
  return <Stack screenOptions={stackScreenOptions} />;
}
