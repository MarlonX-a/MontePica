import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import useSession, { getSessionDestination } from '@/shared/session/useSession';
import { nativeTabsColors } from '@/shared/theme/stackScreenOptions';

const tabs = [
  { name: '(dashboard)', label: 'Inicio', sf: 'house', md: 'home' },
  { name: '(orders)', label: 'Pedidos', sf: 'list.bullet.rectangle', md: 'receipt_long' },
  { name: '(tables)', label: 'Mesas', sf: 'qrcode', md: 'qr_code_2' },
  { name: '(finance)', label: 'Finanzas', sf: 'chart.bar', md: 'bar_chart' },
  { name: '(more)', label: 'Más', sf: 'ellipsis.circle', md: 'more_horiz' },
];

export default function Layout() {
  const { session } = useSession();
  const destination = getSessionDestination(session);
  if (!destination) return <Redirect href="/login" />;
  if (session.user.role.code !== 'admin') return <Redirect href={destination} />;
  return (
    <NativeTabs {...nativeTabsColors}>
      {tabs.map(({ name, label, sf, md }) => (
        <NativeTabs.Trigger key={name} name={name}>
          <NativeTabs.Trigger.Icon sf={sf} md={md} />
          <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
