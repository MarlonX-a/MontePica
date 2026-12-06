import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput } from 'react-native';
import { Stack, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { changePassword, getAuthenticatedUser } from '@/features/auth/api/authApi';
import { validateNewPassword } from '@/features/auth/validators/newPasswordValidator';
import { clearSession, getSessionSnapshot } from '@/shared/session/sessionStore';
import useSession from '@/shared/session/useSession';
import palette from '@/shared/theme/palette.json';

const fields = [
  { name: 'current', label: 'Contraseña actual', autoComplete: 'current-password' },
  { name: 'next', label: 'Contraseña nueva', autoComplete: 'new-password' },
  { name: 'confirmation', label: 'Confirmar contraseña nueva', autoComplete: 'new-password' },
];

function validate({ current, next, confirmation }) {
  if (!current || current.length > 128) return 'Ingresa tu contraseña actual.';
  return validateNewPassword(next, confirmation);
}

function CancelButton({ disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Cancelar cambio de contraseña"
      disabled={disabled}
      onPress={() => router.back()}
      className="min-h-[44px] justify-center px-1"
    >
      <Text className="text-base text-mp-green">Cancelar</Text>
    </Pressable>
  );
}

export default function ChangePasswordScreen() {
  const { closing } = useSession();
  const [values, setValues] = useState({ current: '', next: '', confirmation: '' });
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const lock = useRef(false);

  async function submit() {
    if (lock.current || closing) return;
    const problem = validate(values);
    setMessage(problem);
    if (problem) return;

    lock.current = true;
    setSaving(true);
    const { generation } = getSessionSnapshot();
    try {
      await getAuthenticatedUser();
      if (getSessionSnapshot().generation !== generation) return;
      await changePassword(values.current, values.next, generation);
      await clearSession(generation, 'Contraseña cambiada. Inicia sesión con tu nueva contraseña.');
    } catch (error) {
      if (getSessionSnapshot().generation !== generation) return;
      const detail = error.response?.data?.message;
      setMessage(Array.isArray(detail) ? detail.join(' ') : detail ||
        'No se pudo confirmar el cambio. Comprueba la conexión antes de volver a intentarlo.');
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} className="flex-1 bg-mp-cream">
      <Stack.Screen options={{ headerLeft: () => <CancelButton disabled={saving || closing} /> }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 24 }}
      >
        {fields.map(({ name, label, autoComplete }) => (
          <TextInput
            key={name}
            accessibilityLabel={label}
            placeholder={label}
            placeholderTextColor={palette.muted}
            secureTextEntry
            autoComplete={autoComplete}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={128}
            editable={!saving}
            value={values[name]}
            onChangeText={(value) => setValues((previous) => ({ ...previous, [name]: value }))}
            className="mb-3 rounded-xl border border-mp-line bg-white px-4 py-3 text-mp-forest"
          />
        ))}
        {message ? <Text accessibilityRole="alert" className="mb-3 text-mp-red">{message}</Text> : null}
        <Pressable accessibilityRole="button" accessibilityLabel="Guardar contraseña" disabled={saving || closing} onPress={submit}
          className="min-h-[48px] items-center justify-center rounded-xl bg-mp-green px-4">
          <Text className="font-bold text-white">{saving ? 'Guardando…' : 'Guardar contraseña'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
