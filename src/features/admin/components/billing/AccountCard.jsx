import { Pressable, Text, View } from 'react-native';
import { Badge } from '@/features/admin/components/AdminUI';
import {
  accountStatus,
  describePlace,
} from '@/features/admin/data/billingMapper';
import { formatDateTime } from '@/shared/format/formatDateTime';
import { formatMoney } from '@/shared/format/formatMoney';

export default function AccountCard({ account, places, onPress }) {
  const place = describePlace(account, places);
  const status = accountStatus(account);
  const isOpen = account.status === 'open';
  const amountCents = isOpen ? account.pendingCents : account.paidCents;
  const amount = formatMoney(amountCents, account.currency);
  const who = [place.title, place.subtitle].filter(Boolean).join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${who}, ${status.label}, ${isOpen ? 'pendiente' : 'pagado'} ${amount}`}
      onPress={onPress}
      className="mb-3 min-h-20 flex-row items-center gap-3 rounded-2xl bg-white p-4 active:bg-mp-mist"
    >
      <View className="flex-1">
        <Text
          numberOfLines={1}
          className="text-base font-semibold text-mp-forest"
        >
          {place.title}
          {place.subtitle ? (
            <Text className="font-normal text-mp-ink"> · {place.subtitle}</Text>
          ) : null}
        </Text>
        <Text className="mt-1 text-sm text-mp-muted">
          {formatDateTime(
            isOpen ? account.createdAt : account.closedAt || account.createdAt,
          )}
        </Text>
        <View className="mt-2">
          <Badge tone={status.tone}>{status.label}</Badge>
        </View>
      </View>
      <View className="items-end">
        <Text className="text-xl font-bold text-mp-forest">{amount}</Text>
        <Text className="text-sm text-mp-muted">
          {isOpen ? 'pendiente' : 'pagado'}
        </Text>
      </View>
    </Pressable>
  );
}
