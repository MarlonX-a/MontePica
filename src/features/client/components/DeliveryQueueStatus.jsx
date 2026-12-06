import { Pressable, Text, View } from 'react-native';

function Action({ children, onPress, disabled }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={String(children)} onPress={onPress} disabled={disabled} className="min-h-[44px] justify-center self-start">
      <Text className="text-xs font-bold text-mp-green">{children}</Text>
    </Pressable>
  );
}

export default function DeliveryQueueStatus({ queue, reviewing, submitting, onRetry, onDiscard, onReview }) {
  const { operation, confirmed, busy, sending, ready, error } = queue;
  const status = operation?.status;
  const locked = busy || submitting;
  const requiresReview = status === 'review' || status === 'blocked';
  let label = '';
  if (operation) {
    if (sending) label = 'Enviando solicitud…';
    else label = requiresReview ? 'Requiere revisión' : 'Pendiente de envío';
  }

  return (
    <View className="mb-3">
      {!ready && !error ? <Text className="text-xs text-mp-muted">Consultando solicitudes guardadas…</Text> : null}
      {confirmed ? <Text accessibilityLiveRegion="polite" className="text-xs font-bold text-mp-flag">Solicitud registrada</Text> : null}
      {error ? <Text accessibilityRole="alert" className="text-xs text-mp-red">{error}</Text> : null}
      {label && !confirmed ? <Text accessibilityLiveRegion="polite" className="text-sm font-bold text-mp-forest">{label}</Text> : null}
      {operation?.message && !reviewing ? <Text className="mt-1 text-xs text-mp-muted">{operation.message}</Text> : null}
      {status === 'attempted' && !confirmed && !busy ? (
        <Text className="mt-1 text-xs text-mp-muted">El envío aún no está confirmado. El siguiente intento usará los mismos datos.</Text>
      ) : null}
      {status === 'queued' && !busy ? (
        <Text className="mt-1 text-xs text-mp-muted">La app intentará enviarla al recuperar la conexión.</Text>
      ) : null}
      {operation && !requiresReview ? <Action onPress={onRetry} disabled={locked}>Reintentar envío</Action> : null}
      {!ready && error ? <Action onPress={onRetry} disabled={locked}>Reintentar lectura</Action> : null}
      {status === 'review' && !reviewing ? <Action onPress={onReview} disabled={locked}>Revisar datos y cobertura</Action> : null}
      {['queued', 'review'].includes(status) ? <Action onPress={() => onDiscard(operation.key)} disabled={locked}>Descartar solicitud guardada</Action> : null}
    </View>
  );
}
