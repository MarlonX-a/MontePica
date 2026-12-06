import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import useSession, { getSessionDestination } from '@/shared/session/useSession';
import { nativeTabsColors } from '@/shared/theme/stackScreenOptions';

export default function Layout() {
  const { session } = useSession();
  const destination = getSessionDestination(session);
  if (!destination) return <Redirect href="/login" />;
  if (session.user.role.code !== 'worker') return <Redirect href={destination} />;
  return (
    <NativeTabs {...nativeTabsColors}>
      <NativeTabs.Trigger name="(orders)">
        <NativeTabs.Trigger.Icon sf="list.bullet.clipboard" md="assignment" />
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
  );
}
