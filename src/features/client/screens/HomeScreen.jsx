import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  Bike,
  ChevronRight,
  ReceiptText,
  ScanLine,
  Star,
} from 'lucide-react-native';
import ActionButton from '@/features/client/components/ActionButton';
import CartButton from '@/features/client/components/CartButton';
import { useCart } from '@/features/client/context/CartContext';
import {
  dineInMenuParams,
  tableLabel,
} from '@/features/client/data/tableParticipation';
import useActiveTable from '@/features/client/hooks/useActiveTable';
import useMyPoints from '@/features/client/hooks/useMyPoints';
import useSession from '@/shared/session/useSession';
import { getFirstName } from '@/shared/session/userDisplay';
import palette from '@/shared/theme/palette.json';

function LinkRow({ Icon, title, detail, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}, ${detail}` : title}
      onPress={onPress}
      className="min-h-14 flex-row items-center border-b border-mp-line py-3 active:opacity-70"
    >
      <Icon size={22} color={palette.green} />
      <Text className="ml-3 flex-1 text-base text-mp-forest">{title}</Text>
      {detail ? (
        <Text className="mr-2 text-base font-semibold text-mp-muted">
          {detail}
        </Text>
      ) : null}
      <ChevronRight size={20} color={palette.muted} />
    </Pressable>
  );
}

function TableCard({ participant }) {
  const isApproved = participant.status === 'approved';
  return (
    <View className="rounded-3xl bg-mp-green p-5">
      <Text className="text-sm font-semibold text-white/80">
        Estás pidiendo en
      </Text>
      <Text className="mt-1 text-2xl font-bold text-white">
        {tableLabel(participant.tableCode)}
      </Text>
      <View className="mt-2 flex-row items-center">
        <View
          className={`mr-2 h-2.5 w-2.5 rounded-full ${isApproved ? 'bg-mp-mist' : 'bg-mp-sand'}`}
        />
        <Text accessibilityLiveRegion="polite" className="text-base text-white">
          {isApproved ? 'Confirmado' : 'Esperando confirmación del mesero'}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          router.navigate({
            pathname: '/menu',
            params: dineInMenuParams(participant),
          })
        }
        className="mt-5 min-h-12 items-center justify-center rounded-2xl bg-white active:opacity-80"
      >
        <Text className="text-base font-bold text-mp-green">Ver menú</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.navigate('/history')}
        className="mt-2 min-h-12 items-center justify-center rounded-2xl active:opacity-80"
      >
        <Text className="text-base font-bold text-white">Mis pedidos</Text>
      </Pressable>
    </View>
  );
}

function OrderChoices() {
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Pedir en mesa. Escanea el QR de tu mesa"
        onPress={() => router.push('/scan-table')}
        className="min-h-[120px] justify-end rounded-3xl bg-mp-green p-5 active:opacity-90"
      >
        <ScanLine size={30} color={palette.white} />
        <Text className="mt-3 text-2xl font-bold text-white">
          Pedir en mesa
        </Text>
        <Text className="mt-1 text-base text-white/80">
          Escanea el QR de tu mesa
        </Text>
      </Pressable>
      <ActionButton
        label="Pedir a domicilio"
        variant="secondary"
        className="mt-3"
        onPress={() =>
          router.navigate({
            pathname: '/menu',
            params: { service: 'delivery' },
          })
        }
      />
    </View>
  );
}

export default function HomeScreen() {
  const { session } = useSession();
  const { availablePoints, status } = useMyPoints();
  const { participant } = useActiveTable();
  const { cartItems } = useCart();
  const service = cartItems.some((item) => item.service === 'dine-in')
    ? 'dine-in'
    : 'delivery';
  const firstName = getFirstName(session?.user?.name);
  const approvedVisitId =
    participant?.status === 'approved' ? participant.visitId : undefined;

  return (
    <SafeAreaView
      edges={['left', 'right']}
      style={{ flex: 1, backgroundColor: palette.cream }}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 24,
        }}
      >
        <View className="mb-5 flex-row items-center justify-between">
          <Text
            accessibilityRole="header"
            className="flex-1 text-2xl font-bold text-mp-forest"
          >
            {firstName ? `Hola, ${firstName}` : 'Hola'}
          </Text>
          <CartButton
            onPress={() =>
              router.navigate({ pathname: '/orders', params: { service } })
            }
          />
        </View>

        {participant ? (
          <TableCard participant={participant} />
        ) : (
          <OrderChoices />
        )}

        <View className="mt-6">
          {participant ? null : (
            <LinkRow
              Icon={ReceiptText}
              title="Mis pedidos"
              onPress={() => router.navigate('/history')}
            />
          )}
          <LinkRow
            Icon={Star}
            title="Mis puntos"
            detail={status === 'ready' ? String(availablePoints) : undefined}
            onPress={() =>
              router.push({
                pathname: '/rewards',
                params: approvedVisitId ? { visitId: approvedVisitId } : {},
              })
            }
          />
          {participant ? (
            <LinkRow
              Icon={Bike}
              title="Pedir a domicilio"
              onPress={() =>
                router.navigate({
                  pathname: '/menu',
                  params: { service: 'delivery' },
                })
              }
            />
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
