import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ChevronRight, ReceiptText, ScanLine, Star, Utensils } from 'lucide-react-native';
import { useCart } from '@/features/client/context/CartContext';
import CartButton from '@/features/client/components/CartButton';
import useMyPoints from '@/features/client/hooks/useMyPoints';
import useSession from '@/shared/session/useSession';
import { getFirstName } from '@/shared/session/userDisplay';
import palette from '@/shared/theme/palette.json';

function ActionRow({ Icon, title, subtitle, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      className="mb-3 min-h-[72px] flex-row items-center rounded-2xl border border-mp-line bg-white px-4 py-3 active:bg-mp-mist"
    >
      <View className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-mp-mist">
        <Icon size={22} color={palette.green} />
      </View>
      <View className="flex-1">
        <Text className="text-sm font-bold text-mp-forest">{title}</Text>
        <Text className="mt-0.5 text-xs text-mp-muted">{subtitle}</Text>
      </View>
      <ChevronRight size={20} color={palette.muted} />
    </Pressable>
  );
}

function PointsCard({ availablePoints, status }) {
  const value = status === 'ready' ? String(availablePoints) : '—';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        status === 'ready'
          ? `Mis puntos y recompensas, ${availablePoints} puntos disponibles`
          : 'Mis puntos y recompensas'
      }
      onPress={() => router.push('/rewards')}
      className="mb-5 min-h-[88px] flex-row items-center rounded-2xl bg-mp-green px-4 py-4 active:opacity-90"
    >
      <View className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-white/20">
        <Star size={22} color={palette.white} />
      </View>
      <View className="flex-1">
        <Text className="text-xs font-medium text-white/80">Puntos disponibles</Text>
        <Text className="text-3xl font-bold text-white">{value}</Text>
      </View>
      <ChevronRight size={20} color={palette.white} />
    </Pressable>
  );
}

export default function HomeScreen() {
  const { session } = useSession();
  const { availablePoints, status } = useMyPoints();
  const { cartItems } = useCart();
  const service = cartItems.some((item) => item.service === 'dine-in') ? 'dine-in' : 'delivery';
  const firstName = getFirstName(session?.user?.name);

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: palette.cream }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 }}
      >
        <View className="mb-5 flex-row items-center justify-between">
          <Text className="flex-1 text-2xl font-bold text-mp-forest">
            {firstName ? `Hola, ${firstName}` : 'Hola'}
          </Text>
          <CartButton onPress={() => router.navigate({ pathname: '/orders', params: { service } })} />
        </View>

        <PointsCard availablePoints={availablePoints} status={status} />

        <ActionRow
          Icon={ScanLine}
          title="Escanear mesa"
          subtitle="Pide desde tu mesa en el local"
          onPress={() => router.push('/scan-table')}
        />
        <ActionRow
          Icon={Utensils}
          title="Ver menú"
          subtitle="Ceviches y bebidas a domicilio"
          onPress={() =>
            router.push({ pathname: '/menu', params: { service: 'delivery' } })
          }
        />
        <ActionRow
          Icon={ReceiptText}
          title="Mis pedidos"
          subtitle="Consulta el estado de tus pedidos"
          onPress={() => router.push('/history')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
