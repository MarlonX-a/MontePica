import '../../global.css';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { getAuthenticatedUser } from '@/features/auth/api/authApi';
import { getSessionSnapshot, restoreCurrentSession, updateSession } from '@/shared/session/sessionStore';
import palette from '@/shared/theme/palette.json';
import { stackScreenOptions } from '@/shared/theme/stackScreenOptions';

async function checkSession() {
  const restored = await restoreCurrentSession();
  if (!restored) return;
  const { generation } = getSessionSnapshot();
  try {
    const user = await getAuthenticatedUser();
    await updateSession(generation, { user });
  } catch (error) {
    if (generation !== getSessionSnapshot().generation) return;
    // A restored client can access local data when the API is unreachable.
    // Axios and the server still validate the session for every protected send.
    if (!error.response && restored.user.role?.code === 'client') return;
    throw error;
  }
}

export default function RootLayout() {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let active = true;
    checkSession().then(
      () => { if (active) setStatus('ready'); },
      () => { if (active) setStatus('error'); },
    );
    return () => { active = false; };
  }, [attempt]);

  if (status === 'ready') {
    return (
      <Stack screenOptions={{ headerShown: false, animation: 'none' }}>
        <Stack.Screen
          name="change-password"
          options={{
            ...stackScreenOptions,
            presentation: 'modal',
            headerShown: true,
            title: 'Cambiar contraseña',
            headerLargeTitleEnabled: false,
          }}
        />
      </Stack>
    );
  }

  return (
    <View className="flex-1 items-center justify-center gap-4 bg-mp-cream px-6">
      {status === 'error' ? (
        <>
          <Text accessibilityRole="alert" className="text-center text-mp-ink">No se pudo comprobar la sesión. Revisa la conexión e inténtalo de nuevo.</Text>
          <Pressable accessibilityRole="button" className="min-h-12 justify-center px-4" onPress={() => {
            setStatus('loading');
            setAttempt((previous) => previous + 1);
          }}>
            <Text className="font-bold text-mp-green">Reintentar</Text>
          </Pressable>
        </>
      ) : <ActivityIndicator accessibilityLabel="Comprobando sesión" color={palette.green} />}
    </View>
  );
}
