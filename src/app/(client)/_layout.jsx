import { Redirect, Stack } from 'expo-router';
import useDeliveryNotificationNavigation from '@/features/client/hooks/useDeliveryNotificationNavigation';
import useDeliveryQueueSync from '@/features/client/hooks/useDeliveryQueueSync';
import useSession, { getSessionDestination } from '@/shared/session/useSession';
import { CartProvider } from '@/features/client/context/CartContext';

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
      <Stack screenOptions={{ headerShown: false, animation: 'none' }} />
    </CartProvider>
  );
}
