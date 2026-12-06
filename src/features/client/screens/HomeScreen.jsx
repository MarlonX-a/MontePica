import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import BottomNavigation from '@/features/client/components/BottomNavigation';
import CartButton from '@/features/client/components/CartButton';
import { logoutUser } from '@/shared/api/apiClient';
import useSession from '@/shared/session/useSession';

function OrderButton({ icon, title, subtitle, primary, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`min-h-[104px] flex-1 rounded-2xl px-3 py-3 ${primary ? 'bg-[#b7472a]' : 'border border-[#eadfd2] bg-white'}`}
    >
      <View
        className={`mb-2 h-8 w-8 items-center justify-center rounded-full ${primary ? 'bg-white/20' : 'bg-[#fff0e7]'}`}
      >
        <Text className={`text-lg ${primary ? 'text-white' : 'text-[#b7472a]'}`}>
          {icon}
        </Text>
      </View>
      <Text
        className={`text-xs font-bold ${primary ? 'text-white' : 'text-[#332d28]'}`}
      >
        {title}
      </Text>
      <Text
        className={`mt-0.5 text-[10px] ${primary ? 'text-white/80' : 'text-[#8b8178]'}`}
      >
        {subtitle}
      </Text>
    </Pressable>
  );
}

async function handleTabPress(tab) {
  if (tab === 'orders') {
    router.push('/orders');
    return;
  }
  if (tab === 'profile') {
    await logoutUser();
  }
}

export default function HomeScreen() {
  const { session } = useSession();
  const name = session?.user?.name?.trim();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff8ef' }}>
      <View className="flex-1 bg-[#fff8ef]">
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 }}
        >
          <View className="mb-5 flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-2xl font-bold text-[#332d28]">
                {name ? `Hola, ${name}` : 'Hola'}
              </Text>
              <Text className="mt-0.5 text-xs text-[#8b8178]">
                Mesa aún no vinculada
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              <CartButton onPress={() => router.push('/orders')} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar sesión"
                onPress={async () => {
                  await logoutUser();
                }}
                className="h-10 items-center justify-center rounded-full bg-white px-3 active:bg-[#fff0e4]"
              >
                <Text className="text-[11px] font-semibold text-[#b7472a]">
                  Salir
                </Text>
              </Pressable>
            </View>
          </View>

          <View className="relative h-[280px] justify-end overflow-hidden rounded-[20px]">
            <Image
              source={require('../../../../assets/encebollado-manabita.png')}
              accessibilityLabel="Encebollado manabita con chifles"
              resizeMode="cover"
              className="absolute inset-0 h-full w-full"
            />
            <View className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1">
              <Text className="text-[10px] font-semibold text-[#8a4a34]">
                Favorito de la casa
              </Text>
            </View>
            <View className="rounded-b-[20px] bg-black/55 px-4 pb-3 pt-5">
              <View className="flex-row items-end justify-between">
                <View className="mr-3 flex-1">
                  <Text className="text-lg font-bold text-white">
                    Encebollado manabita
                  </Text>
                  <Text className="mt-0.5 text-[11px] text-white/90">
                    Con chifle y ají de la casa
                  </Text>
                </View>
                <Text className="text-sm font-bold text-white">$5.50</Text>
              </View>
            </View>
          </View>

          <View className="mb-3 mt-5">
            <Text className="text-sm font-semibold text-[#514941]">
              ¿Cómo quieres pedir?
            </Text>
          </View>
          <View className="flex-row gap-3">
            <OrderButton
              icon="→"
              title="Pedir a domicilio"
              subtitle="Lo llevamos hasta ti"
              primary
              onPress={() =>
                router.push({
                  pathname: '/menu',
                  params: { service: 'delivery' },
                })
              }
            />
            <OrderButton
              icon="⌂"
              title="Para servirse"
              subtitle="Disfruta en el local"
              onPress={() => router.push('/scan-table')}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/rewards')}
            className="mt-4 rounded-2xl border border-[#eadfd2] bg-white p-4"
          >
            <Text className="text-sm font-semibold text-[#332d28]">Mis puntos y recompensas</Text>
            <Text className="mt-1 text-[10px] text-[#8b8178]">Consulta tu saldo y movimientos</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/change-password')}
            className="mt-3 rounded-2xl border border-[#eadfd2] bg-white p-4"
          >
            <Text className="text-center text-sm font-semibold text-[#b7472a]">Cambiar contraseña</Text>
          </Pressable>
        </ScrollView>

        <BottomNavigation activeTab="home" onTabPress={handleTabPress} />
      </View>
    </SafeAreaView>
  );
}
