import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/shared/theme/stackScreenOptions';

export const unstable_settings = { anchor: 'orders' };

export default function Layout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="orders" options={{ title: 'Carrito' }} />
      <Stack.Screen name="history" options={{ title: 'Mis pedidos' }} />
      <Stack.Screen name="order/[id]" options={{ title: 'Tu pedido' }} />
      <Stack.Screen name="bill/[id]" options={{ title: 'Tu cuenta' }} />
      <Stack.Screen name="delivery-address/index" options={{ title: 'Dirección de entrega' }} />
      <Stack.Screen name="delivery-address/new" options={{ title: 'Agregar dirección' }} />
    </Stack>
  );
}
