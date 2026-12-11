import { Text, View } from 'react-native';
import ActionButton from '@/features/client/components/ActionButton';

// The only error shown at a time: what happened and the one action that resolves it.
export default function FailureMessage({
  message,
  actionLabel,
  onAction,
  busy = false,
}) {
  if (!message) return null;
  return (
    <View className="rounded-2xl bg-mp-rose p-4">
      <Text accessibilityRole="alert" className="text-sm leading-5 text-mp-red">
        {message}
      </Text>
      {actionLabel ? (
        <ActionButton
          label={actionLabel}
          onPress={onAction}
          busy={busy}
          variant="danger"
          className="mt-3"
        />
      ) : null}
    </View>
  );
}
