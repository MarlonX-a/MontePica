import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import useFloor, { refreshFloor } from '@/features/waiter/hooks/useFloor';
import useLivePolling from '@/shared/hooks/useLivePolling';
import useSession, { getSessionDestination } from '@/shared/session/useSession';
import palette from '@/shared/theme/palette.json';
import { nativeTabsColors } from '@/shared/theme/stackScreenOptions';

// The floor is polled here, while any waiter tab is visible, so the badge stays live on every tab.
function WaiterTabs() {
  useLivePolling(refreshFloor);
  const { attentionCount } = useFloor();
  return (
    <NativeTabs {...nativeTabsColors} badgeBackgroundColor={palette.red}>
      <NativeTabs.Trigger name="(board)">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' }}
          md="table_restaurant"
        />
        <NativeTabs.Trigger.Label>Mesas</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Badge hidden={!attentionCount}>
          {String(attentionCount)}
        </NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(orders)">
        <NativeTabs.Trigger.Icon sf="list.bullet.clipboard" md="assignment" />
        <NativeTabs.Trigger.Label>Comandas</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(account)">
        <NativeTabs.Trigger.Icon
          sf={{
            default: 'person.crop.circle',
            selected: 'person.crop.circle.fill',
          }}
          md="account_circle"
        />
        <NativeTabs.Trigger.Label>Cuenta</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

export default function Layout() {
  const { session } = useSession();
  const destination = getSessionDestination(session);
  if (!destination) return <Redirect href="/login" />;
  if (session.user.role.code !== 'worker')
    return <Redirect href={destination} />;
  return <WaiterTabs />;
}
