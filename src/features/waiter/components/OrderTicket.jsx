import { Text, View } from 'react-native';
import { Card, Tag } from '@/features/waiter/components/WaiterUI';

function TicketLine({ item }) {
  return (
    <View className="flex-row items-start border-t border-mp-line py-2">
      <Text className="w-12 text-lg font-bold text-mp-green">
        {item.quantity}×
      </Text>
      <View className="flex-1">
        <Text className="text-base font-semibold text-mp-forest">
          {item.name}
        </Text>
        {item.notes ? (
          <Text className="mt-0.5 text-sm text-mp-red">Nota: {item.notes}</Text>
        ) : null}
      </View>
      <Text className="ml-2 text-sm text-mp-muted">{item.subtotalLabel}</Text>
    </View>
  );
}

// A kitchen ticket: who ordered, each product with quantity and notes, then the actions passed in.
export default function OrderTicket({ order, heading, children }) {
  return (
    <Card>
      <View className="mb-2 flex-row items-start justify-between">
        <View className="mr-2 flex-1">
          <Text className="text-lg font-bold text-mp-forest">
            {heading ?? order.orderedBy}
          </Text>
          <Text className="text-sm text-mp-muted">{order.timeLabel}</Text>
        </View>
        <View className="items-end gap-1">
          <Tag
            label={order.statusLabel}
            tone={order.status === 'ready' ? 'info' : 'neutral'}
          />
          {order.createdByStaff ? (
            <Tag label="Lo agregó el mesero" tone="info" />
          ) : null}
        </View>
      </View>
      {order.items.map((item) => (
        <TicketLine key={item.id} item={item} />
      ))}
      {order.notes ? (
        <View className="mt-1 rounded-xl bg-mp-sand px-3 py-2">
          <Text className="text-sm font-semibold text-mp-ink">
            Nota del pedido
          </Text>
          <Text className="text-base text-mp-forest">{order.notes}</Text>
        </View>
      ) : null}
      <View className="mt-2 flex-row justify-between border-t border-mp-line pt-2">
        <Text className="text-base text-mp-ink">Total</Text>
        <Text className="text-base font-bold text-mp-forest">
          {order.totalLabel}
        </Text>
      </View>
      {children}
    </Card>
  );
}
