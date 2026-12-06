import { useState } from 'react';
import { Link } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { View, Text, TextInput, Pressable } from 'react-native';
import {
  validateLoginField,
  validateLoginForm,
} from '@/features/auth/validators/loginValidator';
import palette from '@/shared/theme/palette.json';

export default function LoginForm({ onValidSubmit }) {
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [touched, setTouched] = useState({ email: false, password: false });
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(field, value) {
    setValues((currentValues) => ({ ...currentValues, [field]: value }));
    setSubmitError('');

    if (touched[field]) {
      setErrors((currentErrors) => ({
        ...currentErrors,
        [field]: validateLoginField(field, value),
      }));
    }
  }

  function handleBlur(field) {
    setTouched((currentTouched) => ({ ...currentTouched, [field]: true }));
    setErrors((currentErrors) => ({
      ...currentErrors,
      [field]: validateLoginField(field, values[field]),
    }));
  }

  async function handleSubmit() {
    if (isSubmitting) return;

    const nextErrors = validateLoginForm(values);
    setTouched({ email: true, password: true });
    setErrors(nextErrors);

    if (nextErrors.email || nextErrors.password) return;

    setSubmitError('');
    setIsSubmitting(true);

    try {
      const result = await onValidSubmit?.(values);
      setSubmitError(result?.error || '');
    } catch (error) {
      const apiMessage = error?.response?.data?.message;
      const message = Array.isArray(apiMessage)
        ? apiMessage.join(' ')
        : apiMessage;

      setSubmitError(
        typeof message === 'string'
          ? message
          : 'No se pudo iniciar sesión. Verifica tus datos e inténtalo de nuevo.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <View>
      <Text className="mb-1 mt-4 text-sm text-mp-ink">
        Correo electrónico
      </Text>
      <TextInput
        value={values.email}
        onChangeText={(value) => handleChange('email', value)}
        onBlur={() => handleBlur('email')}
        placeholder="tucorreo@gmail.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel="Correo electrónico"
        accessibilityHint={errors.email || undefined}
        placeholderTextColor={palette.muted}
        className={`rounded-xl border bg-white px-4 py-3 text-mp-forest ${errors.email ? 'border-mp-red' : 'border-mp-line'}`}
      />
      {errors.email ? (
        <Text className="mt-1 text-sm text-mp-red" accessibilityRole="alert">
          {errors.email}
        </Text>
      ) : null}
      <Text className="mb-1 mt-4 text-sm text-mp-ink">
        Contraseña
      </Text>
      <View
        className={`flex-row items-center rounded-xl border bg-white pr-4 ${errors.password ? 'border-mp-red' : 'border-mp-line'}`}
      >
        <TextInput
          value={values.password}
          onChangeText={(value) => handleChange('password', value)}
          onBlur={() => handleBlur('password')}
          placeholder="Ingresa tu contraseña"
          placeholderTextColor={palette.muted}
          secureTextEntry={!passwordVisible}
          accessibilityLabel="Contraseña"
          accessibilityHint={errors.password || undefined}
          className="flex-1 px-4 py-3 text-mp-forest"
        />
        <Pressable
          onPress={() => setPasswordVisible((visible) => !visible)}
          accessibilityRole="button"
          accessibilityLabel={passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          className="min-h-[44px] justify-center pl-2"
        >
          <Text className="text-sm font-semibold text-mp-green">
            {passwordVisible ? 'Ocultar' : 'Mostrar'}
          </Text>
        </Pressable>
      </View>
      {errors.password ? (
        <Text className="mt-1 text-sm text-mp-red" accessibilityRole="alert">
          {errors.password}
        </Text>
      ) : null}
      {submitError ? (
        <Text className="mt-2 text-sm text-mp-red" accessibilityRole="alert">
          {submitError}
        </Text>
      ) : null}
      <Link href="/recover-password" asChild>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="¿Olvidaste tu contraseña?"
          className="mt-3 min-h-[44px] items-end justify-center self-end"
        >
          <Text className="text-sm font-semibold text-mp-green">
            ¿Olvidaste tu contraseña?
          </Text>
        </Pressable>
      </Link>
      <Pressable
        onPress={handleSubmit}
        disabled={isSubmitting}
        accessibilityRole="button"
        accessibilityLabel="Ingresar"
        accessibilityState={{ busy: isSubmitting, disabled: isSubmitting }}
        className={`mt-5 flex-row items-center justify-center rounded-xl bg-mp-green px-4 py-4 ${isSubmitting ? 'opacity-70' : 'active:bg-mp-forest'}`}
      >
        {!isSubmitting ? (
          <ArrowRight size={18} color={palette.white} style={{ marginRight: 8 }} />
        ) : null}
        <Text className="text-center text-sm font-bold text-white">
          {isSubmitting ? 'Ingresando...' : 'Ingresar'}
        </Text>
      </Pressable>
    </View>
  );
}
