import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import Checkbox from 'expo-checkbox';
import { ArrowRight, Check, Circle } from 'lucide-react-native';
import {
  getPasswordRequirements,
  validateRegisterField,
  validateRegisterForm,
} from '@/features/auth/validators/registerValidator';
import palette from '@/shared/theme/palette.json';

const inputClassName =
  'min-h-12 flex-1 rounded-xl border bg-white px-4 py-3 text-sm text-mp-forest';

function RegisterField({
  label,
  placeholder,
  value,
  error,
  onChangeText,
  onBlur,
  keyboardType,
  autoCapitalize,
  autoCorrect,
  secureTextEntry,
  passwordVisible,
  onTogglePassword,
}) {
  const borderClassName = error ? 'border-mp-red' : 'border-mp-line';
  const rightPaddingClassName = secureTextEntry ? 'pr-20' : '';

  return (
    <View className="mb-3">
      <Text className="mb-1.5 text-xs font-medium text-mp-ink">
        {label}
      </Text>
      <View className="flex-row items-center">
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onBlur={onBlur}
          placeholder={placeholder}
          placeholderTextColor={palette.muted}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          secureTextEntry={secureTextEntry && !passwordVisible}
          accessibilityLabel={label}
          accessibilityHint={error || undefined}
          className={`${inputClassName} ${borderClassName} ${rightPaddingClassName}`}
        />
        {secureTextEntry ? (
          <Pressable
            onPress={onTogglePassword}
            accessibilityRole="button"
            accessibilityLabel={passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute right-3 min-h-[44px] justify-center px-1"
          >
            <Text className="text-xs font-semibold text-mp-green">
              {passwordVisible ? 'Ocultar' : 'Mostrar'}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text className="mt-1 text-xs text-mp-red" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export default function RegisterForm({ onRegistered }) {
  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(field, value) {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    setSubmitError('');

    setErrors((currentErrors) => {
      const nextErrors = { ...currentErrors };

      if (touched[field]) {
        nextErrors[field] = validateRegisterField(field, value, nextValues);
      }

      if (field === 'password' && touched.confirmPassword) {
        nextErrors.confirmPassword = validateRegisterField(
          'confirmPassword',
          nextValues.confirmPassword,
          nextValues,
        );
      }

      return nextErrors;
    });
  }

  function handleBlur(field) {
    setTouched((currentTouched) => ({ ...currentTouched, [field]: true }));
    setErrors((currentErrors) => ({
      ...currentErrors,
      [field]: validateRegisterField(field, values[field], values),
    }));
  }

  function handleTermsChange(value) {
    setTermsAccepted(value);
    setSubmitError('');

    if (touched.terms) {
      setErrors((currentErrors) => ({
        ...currentErrors,
        terms: validateRegisterField('terms', value),
      }));
    }
  }

  async function handleSubmit() {
    if (isSubmitting) return;

    setTouched({
      name: true,
      email: true,
      phone: true,
      password: true,
      confirmPassword: true,
      terms: true,
    });
    const nextErrors = validateRegisterForm(values, termsAccepted);
    setErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) return;

    const { name, email, phone, password } = values;
    setSubmitError('');
    setIsSubmitting(true);

    try {
      const result = await onRegistered?.({
        name,
        email,
        phone,
        password,
        termsAccepted,
      });
      setSubmitError(result?.error || '');
    } catch (error) {
      const apiMessage = error?.response?.data?.message;
      const message = Array.isArray(apiMessage)
        ? apiMessage.join(' ')
        : apiMessage;

      if (error?.code === 'SESSION_STORAGE_FAILED') {
        setSubmitError(
          'La cuenta se creó, pero no se pudo guardar la sesión en este dispositivo. Intenta iniciar sesión.',
        );
      } else if (typeof message === 'string' && message.trim()) {
        setSubmitError(message);
      } else if (error?.request && !error?.response) {
        setSubmitError(
          'No se pudo conectar. Comprueba la conexión a internet del dispositivo.',
        );
      } else if (error?.response) {
        setSubmitError(
          'No se pudo completar el registro. Revisa los datos e inténtalo de nuevo.',
        );
      } else {
        setSubmitError('No se pudo completar el registro. Inténtalo de nuevo.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const passwordRequirements = getPasswordRequirements(values.password);
  const passwordIsValid = passwordRequirements.every(
    (requirement) => requirement.valid,
  );

  return (
    <View className="w-full">
      <RegisterField
        label="Nombre completo"
        placeholder="Juanito Chan"
        value={values.name}
        error={errors.name}
        onChangeText={(value) => handleChange('name', value)}
        onBlur={() => handleBlur('name')}
        autoCapitalize="words"
      />

      <RegisterField
        label="Correo electrónico"
        placeholder="picamonte@gmail.com"
        value={values.email}
        error={errors.email}
        onChangeText={(value) => handleChange('email', value)}
        onBlur={() => handleBlur('email')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <RegisterField
        label="Teléfono"
        placeholder="0984561234"
        value={values.phone}
        error={errors.phone}
        onChangeText={(value) => handleChange('phone', value)}
        onBlur={() => handleBlur('phone')}
        keyboardType="phone-pad"
        autoCapitalize="none"
      />
      <RegisterField
        label="Contraseña"
        placeholder="Ingresa tu contraseña"
        value={values.password}
        error={errors.password}
        onChangeText={(value) => handleChange('password', value)}
        onBlur={() => handleBlur('password')}
        secureTextEntry
        passwordVisible={passwordVisible}
        onTogglePassword={() => setPasswordVisible((visible) => !visible)}
      />
      <View className="-mt-1 mb-3 flex-row items-center">
        <View
          className={`mr-2 h-4 w-4 items-center justify-center rounded-full border ${passwordIsValid ? 'border-mp-flag' : 'border-mp-line'}`}
        >
          {passwordIsValid
            ? <Check size={10} strokeWidth={3} color={palette.flag} />
            : <Circle size={4} strokeWidth={5} color={palette.muted} />}
        </View>
        <Text
          className={`text-xs ${passwordIsValid ? 'text-mp-flag' : 'text-mp-muted'}`}
        >
          8 caracteres, una mayúscula y un número
        </Text>
      </View>
      <RegisterField
        label="Confirmar contraseña"
        placeholder="Ingresa nuevamente tu contraseña"
        value={values.confirmPassword}
        error={errors.confirmPassword}
        onChangeText={(value) => handleChange('confirmPassword', value)}
        onBlur={() => handleBlur('confirmPassword')}
        secureTextEntry
        passwordVisible={confirmationVisible}
        onTogglePassword={() =>
          setConfirmationVisible((visible) => !visible)
        }
      />

      <View className="mb-1 flex-row items-center">
        <Checkbox
          value={termsAccepted}
          onValueChange={handleTermsChange}
          color={termsAccepted ? palette.green : undefined}
          style={{ marginRight: 9, width: 18, height: 18 }}
        />
        <Text className="flex-1 text-xs leading-4 text-mp-muted">
          Acepto los términos y políticas de privacidad.
        </Text>
      </View>
      {errors.terms ? (
        <Text className="mt-1 text-xs text-mp-red" accessibilityRole="alert">
          {errors.terms}
        </Text>
      ) : null}
      {submitError ? (
        <Text className="mt-1 text-xs text-mp-red" accessibilityRole="alert">
          {submitError}
        </Text>
      ) : null}

      <Pressable
        onPress={handleSubmit}
        disabled={isSubmitting}
        accessibilityRole="button"
        accessibilityLabel="Crear cuenta"
        accessibilityState={{ busy: isSubmitting, disabled: isSubmitting }}
        className={`mt-4 min-h-12 flex-row items-center justify-center rounded-xl bg-mp-green px-4 py-3 ${isSubmitting ? 'opacity-70' : 'active:bg-mp-forest'}`}
      >
        {!isSubmitting ? (
          <ArrowRight size={18} color={palette.white} style={{ marginRight: 8 }} />
        ) : null}
        <Text className="text-sm font-bold text-white">
          {isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}
        </Text>
      </Pressable>
    </View>
  );
}
