import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import useDeliveryNotificationNavigation from '@/features/client/hooks/useDeliveryNotificationNavigation';
import useDeliveryQueueSync from '@/features/client/hooks/useDeliveryQueueSync';
import useSession, { getSessionDestination } from '@/shared/session/useSession';
import { CartProvider } from '@/features/client/context/CartContext';
import { nativeTabsColors } from '@/shared/theme/stackScreenOptions';

export default function Layout() {
  const { session, generation, closing } = useSession();
  const destination = getSessionDestination(session);
  const isClient = !closing && session?.user?.role?.code === 'client';
  useDeliveryNotificationNavigation(generation, isClient);
  useDeliveryQueueSync(isClient ? session.user.id : null, generation);
  if (!destination) return <Redirect href="/login" />;
  if (session.user.role.code !== 'client') return <Redirect href={destination} />;
  return (
    <CartProvider key={`${session.user.id}:${generation}`}>
      <NativeTabs {...nativeTabsColors}>
        <NativeTabs.Trigger name="(home)">
          <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
          <NativeTabs.Trigger.Label>Inicio</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(menu)">
          <NativeTabs.Trigger.Icon sf="fork.knife" md="restaurant_menu" />
          <NativeTabs.Trigger.Label>Menú</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(orders)">
          <NativeTabs.Trigger.Icon sf={{ default: 'bag', selected: 'bag.fill' }} md="receipt_long" />
          <NativeTabs.Trigger.Label>Pedidos</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(account)">
          <NativeTabs.Trigger.Icon
            sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }}
            md="account_circle"
          />
          <NativeTabs.Trigger.Label>Cuenta</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    </CartProvider>
  );
}
