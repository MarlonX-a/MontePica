import { Pressable, Text, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { Card } from "@/features/waiter/components/WaiterUI";
import { elapsedLabel } from "@/features/waiter/data/elapsedTime";
import palette from "@/shared/theme/palette.json";

const STATUS_CHIP = {
  ready: "bg-mp-mist text-mp-flag",
  preparing: "bg-mp-sand text-mp-olive",
};

function StatusChip({ order }) {
  const [background, color] = (
    STATUS_CHIP[order.status] ?? "bg-mp-sand text-mp-ink"
  ).split(" ");
  return (
    <View className={`rounded-full px-2 py-0.5 ${background}`}>
      <Text className={`text-xs font-semibold ${color}`}>
        {order.statusLabel}
      </Text>
    </View>
  );
}

function TicketLine({ item }) {
  return (
    <View className="flex-row items-start py-1">
      <Text className="w-8 text-sm font-bold text-mp-green">
        {item.quantity}×
      </Text>
      <View className="flex-1">
        <Text className="text-sm font-semibold text-mp-forest">
          {item.name}
        </Text>
        {item.notes ? (
          <Text className="text-xs text-mp-red">Nota: {item.notes}</Text>
        ) : null}
      </View>
      <Text className="ml-2 text-xs text-mp-muted">{item.subtotalLabel}</Text>
    </View>
  );
}

function TicketHeader({ order, heading, onPressHeading }) {
  const meta = [
    elapsedLabel(order.submittedAt),
    order.createdByStaff ? "agregado por el mesero" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const content = (
    <>
      <View className="mr-2 flex-1">
        <Text className="text-base font-bold text-mp-forest" numberOfLines={1}>
          {heading ?? order.orderedBy}
        </Text>
        {meta ? <Text className="text-xs text-mp-muted">{meta}</Text> : null}
      </View>
      <StatusChip order={order} />
      {onPressHeading ? <ChevronRight size={18} color={palette.muted} /> : null}
    </>
  );
  if (!onPressHeading)
    return <View className="mb-1 flex-row items-center">{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver mesa: ${heading}`}
      onPress={onPressHeading}
      className="mb-1 min-h-11 flex-row items-center"
    >
      {content}
    </Pressable>
  );
}

// Kitchen ticket: who and how long ago, what to prepare with its notes, then the actions passed in.
export default function OrderTicket({
  order,
  heading,
  onPressHeading,
  children,
}) {
  return (
    <Card>
      <TicketHeader
        order={order}
        heading={heading}
        onPressHeading={onPressHeading}
      />
      <View className="border-t border-mp-line pt-1">
        {order.items.map((item) => (
          <TicketLine key={item.id} item={item} />
        ))}
      </View>
      {order.notes ? (
        <Text className="mt-1 rounded-lg bg-mp-sand px-2 py-1 text-xs text-mp-ink">
          Nota del pedido: {order.notes}
        </Text>
      ) : null}
      <Text className="mt-1 text-right text-xs text-mp-muted">
        Total {order.totalLabel}
      </Text>
      {children}
    </Card>
  );
}
