import { Pressable, Text, View } from 'react-native';
import { Badge } from '@/features/admin/components/AdminUI';
import {
  elapsedLabel,
  itemsSummary,
  orderStatus,
  orderWho,
} from '@/features/admin/data/ordersBoardMapper';
import { formatMoney } from '@/shared/format/formatMoney';

export function whoFor(order, board) {
  return orderWho(order, {
    tableCode: board.places.tableCodeByVisit.get(order.visitId),
    alias: board.places.aliasByParticipant.get(order.participantId),
    delivery: board.deliveryFor(order.id),
  });
}

export default function OrderRow({ order, board, now, onPress }) {
  const who = whoFor(order, board);
  const status = orderStatus(order.status);
  const summary = itemsSummary(order.items, board.nameFor);
  const total = formatMoney(order.totalCents, order.currency);
  const elapsed = elapsedLabel(order.submittedAt, now);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${who}. ${summary}. ${total}. ${status.label}, hace ${elapsed}`}
      onPress={onPress}
      className="mb-3 min-h-20 rounded-2xl bg-white p-4 active:bg-mp-mist"
    >
      <View className="flex-row items-start justify-between gap-3">
        <Text
          numberOfLines={1}
          className="flex-1 text-base font-semibold text-mp-forest"
        >
          {who}
        </Text>
        <Text className="text-base font-bold text-mp-forest">{total}</Text>
      </View>
      <Text numberOfLines={2} className="mt-1 text-sm text-mp-ink">
        {summary}
      </Text>
      <View className="mt-2 flex-row items-center justify-between">
        <Badge tone={status.tone}>{status.label}</Badge>
        <Text className="text-sm text-mp-muted">{elapsed}</Text>
      </View>
    </Pressable>
  );
}
