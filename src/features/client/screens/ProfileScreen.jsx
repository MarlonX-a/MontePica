import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BottomNavigation from '@/features/client/components/BottomNavigation';
import { logoutUser } from '@/shared/api/apiClient';
import useSession from '@/shared/session/useSession';

function handleTabPress(tab) {
  if (tab === 'home') router.navigate('/home');
  if (tab === 'menu') router.navigate('/menu');
  if (tab === 'orders') router.navigate('/orders');
}

export default function ProfileScreen() {
  const { session, closing } = useSession();
  const user = session?.user;
  const name = [user?.name, user?.lastName].map((part) => part?.trim()).filter(Boolean).join(' ');

  return (
    <SafeAreaView className="flex-1 bg-[#fff8ef]">
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text accessibilityRole="header" className="mb-4 text-2xl font-bold text-[#332d28]">Mi perfil</Text>
        <View className="rounded-2xl border border-[#eadfd2] bg-white p-4">
          <Text className="text-lg font-semibold text-[#332d28]">{name || 'Mi cuenta'}</Text>
          {user?.email ? <Text className="mt-1 text-sm text-[#75695f]">{user.email}</Text> : null}
          {user?.phone ? <Text className="mt-1 text-sm text-[#75695f]">{user.phone}</Text> : null}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.navigate('/change-password')}
          className="mt-4 rounded-2xl border border-[#eadfd2] bg-white p-4"
        >
          <Text className="font-semibold text-[#332d28]">Cambiar contraseña</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: closing }}
          disabled={closing}
          onPress={() => void logoutUser()}
          className="mt-3 rounded-2xl border border-[#eadfd2] bg-white p-4"
        >
          <Text className="font-semibold text-[#b7472a]">{closing ? 'Cerrando sesión…' : 'Cerrar sesión'}</Text>
        </Pressable>
      </ScrollView>
      <BottomNavigation activeTab="profile" onTabPress={handleTabPress} />
    </SafeAreaView>
  );
}
