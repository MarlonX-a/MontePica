import { Text, Pressable, View } from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import useSession from '@/shared/session/useSession';
import Title from '@/components/ui/Title';
import { BrandMark, FlagStrip } from '@/features/auth/components/AuthBranding';
import LoginForm from '@/features/auth/components/LoginForm';
import { loginWithApi } from '@/features/auth/api/authApi';
import { setCurrentSession } from '@/shared/session/sessionStore';

export default function LoginScreen() {
  const { notice } = useSession();
  return (
    <SafeAreaView className="flex-1 bg-mp-cream">
      <FlagStrip />
      <View className="flex-1 justify-center px-6">
        <View className="mb-3">
          <BrandMark />
        </View>
        <View className="mb-7">
          <Title
            titulo="¡Qué gusto verte!"
            subtitulo="Ingresa para ordenar o administrar el servicio."
          />
        </View>
        {notice ? <Text accessibilityRole="alert" className="mb-4 text-sm text-mp-red">{notice}</Text> : null}
        <LoginForm
          onValidSubmit={async (credentials) => {
            const session = await loginWithApi(credentials);
            await setCurrentSession(session);
          }}
        />
        <Text className="mt-5 text-center text-sm text-mp-muted">
          ¿Primera vez?
        </Text>
        <Link href="/(auth)/register" asChild>
          <Pressable accessibilityRole="link" className="mt-2 min-h-11 justify-center">
            <Text className="text-center text-sm font-medium text-mp-green">
              Crea una cuenta
            </Text>
          </Pressable>
        </Link>
      </View>
    </SafeAreaView>
  );
}
