import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import ActionButton from '@/features/client/components/ActionButton';
import DeliveryLocationControls from '@/features/client/components/DeliveryLocationControls';
import DeliveryQueueStatus from '@/features/client/components/DeliveryQueueStatus';
import DeliveryRoutePreview from '@/features/client/components/DeliveryRoutePreview';
import FailureMessage from '@/features/client/components/FailureMessage';
import useDeliveryLocation from '@/features/client/hooks/useDeliveryLocation';
import useDeliveryRequests from '@/features/client/hooks/useDeliveryRequests';
import { logoutUser } from '@/shared/api/apiClient';
import { formatMoney } from '@/shared/format/formatMoney';
import palette from '@/shared/theme/palette.json';

function Field({
  label,
  value,
  onChangeText,
  multiline = false,
  ...inputProps
}) {
  return (
    <View>
      <Text className="mb-1 text-sm font-semibold text-mp-forest">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        placeholderTextColor={palette.muted}
        textAlignVertical={multiline ? 'top' : 'center'}
        className={`rounded-2xl border border-mp-line bg-white px-4 text-base text-mp-forest ${multiline ? 'min-h-24 py-3' : 'h-12'}`}
        {...inputProps}
      />
    </View>
  );
}

// The coverage request form. On success it goes back to the address list, which shows it "En revisión".
export default function DeliveryAddressFormScreen() {
  const state = useDeliveryRequests();
  const locationState = useDeliveryLocation();
  const { form, update, settings, queue, reviewKey, submitting, uncertain } =
    state;
  const reviewing = Boolean(reviewKey && queue?.operation?.key === reviewKey);
  const canShowForm = queue
    ? queue.ready && (!queue.operation || reviewing)
    : !uncertain;
  const busy = submitting || Boolean(queue?.busy) || locationState.capturing;

  const submit = async () => {
    if (busy) return;
    const sent = queue
      ? await state.submitOffline(locationState.location)
      : await state.submit(false, locationState.location);
    if (!sent) return;
    locationState.remove();
    router.back();
  };
  const review = async () => {
    const body = await state.prepareReview();
    if (body) locationState.restore(body);
  };

  const sessionExpired = state.error.includes('sesión expiró');
  let message = null;
  if (uncertain) {
    message = (
      <FailureMessage
        message="No pudimos confirmar tu solicitud. Reintenta: no se duplicará."
        actionLabel="Reintentar"
        busy={submitting}
        onAction={() =>
          void state.submit(true).then((sent) => sent && router.back())
        }
      />
    );
  } else if (state.error) {
    message = (
      <FailureMessage
        message={state.error}
        actionLabel={sessionExpired ? 'Volver a iniciar sesión' : undefined}
        onAction={() => void logoutUser()}
      />
    );
  } else if (state.fieldError) {
    message = <FailureMessage message={state.fieldError} />;
  }

  return (
    <SafeAreaView
      edges={['left', 'right', 'bottom']}
      className="flex-1 bg-mp-cream"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{ padding: 20, gap: 14 }}
        >
          <Text className="text-base leading-6 text-mp-muted">
            {settings?.coverageDescription ||
              'Revisaremos que tu dirección esté dentro de la cobertura.'}
            {settings
              ? ` Envío: ${formatMoney(settings.shippingFeeCents, settings.currency)}.`
              : ''}
          </Text>
          {queue ? (
            <DeliveryQueueStatus
              queue={queue}
              reviewing={reviewing}
              submitting={submitting}
              onRetry={state.retryQueue}
              onDiscard={state.discardQueue}
              onReview={review}
            />
          ) : null}
          {canShowForm ? (
            <>
              <Field
                label="Quién recibe"
                value={form.recipientName}
                onChangeText={(value) => update('recipientName', value)}
                autoComplete="name"
                textContentType="name"
                maxLength={160}
              />
              <Field
                label="Teléfono"
                value={form.phone}
                onChangeText={(value) => update('phone', value)}
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                maxLength={20}
              />
              <Field
                label="Dirección"
                value={form.address}
                onChangeText={(value) => update('address', value)}
                multiline
                autoComplete="street-address"
                textContentType="fullStreetAddress"
                maxLength={500}
              />
              <Field
                label="Referencias (opcional)"
                value={form.references}
                onChangeText={(value) => update('references', value)}
                placeholder="Color de la casa, piso, punto cercano"
                multiline
                maxLength={500}
              />
              <DeliveryLocationControls
                locationState={locationState}
                disabled={busy}
              />
              {locationState.location && !locationState.capturing ? (
                <DeliveryRoutePreview
                  key={`${locationState.location.latitude},${locationState.location.longitude}`}
                  destination={locationState.location}
                  disabled={busy}
                />
              ) : null}
            </>
          ) : null}
          {message}
          {canShowForm && settings?.enabled ? (
            <ActionButton
              label="Solicitar revisión"
              busy={submitting}
              disabled={busy}
              onPress={() => void submit()}
            />
          ) : null}
          {settings && !settings.enabled ? (
            <Text className="text-base text-mp-forest">
              El servicio a domicilio no está disponible ahora.
            </Text>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
