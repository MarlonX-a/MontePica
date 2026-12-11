import { Text, View } from 'react-native';
import { orderOriginLabel } from '@/features/client/data/orderActions';
import { orderStatusLabel } from '@/features/client/data/orderProgress';
import { formatMoney } from '@/shared/format/formatMoney';
import { orderStatusTones, tones } from '@/shared/theme/tones';

export function StatusChip({ status }) {
  const tone = tones[orderStatusTones[status] ?? 'info'];
  return (
    <View
      className="self-start rounded-full px-3 py-1"
      style={{ backgroundColor: tone.background }}
    >
      <Text className="text-xs font-bold" style={{ color: tone.text }}>
        {orderStatusLabel(status)}
      </Text>
    </View>
  );
}

function ItemRow({ item, currency }) {
  const unitPrice = formatMoney(Number(item.unitPriceCents), currency);
  return (
    <View
      accessible
      accessibilityLabel={`${item.productName || 'Producto'}, ${item.quantity} por ${unitPrice}, subtotal ${formatMoney(Number(item.subtotalCents), currency)}`}
      className="flex-row items-start border-b border-mp-line py-3"
    >
      <View className="mr-3 flex-1">
        <Text className="text-base text-mp-forest">
          {item.productName || 'Producto'}
        </Text>
        <Text className="mt-0.5 text-sm text-mp-muted">
          {item.quantity} × {unitPrice}
        </Text>
        {item.notes ? (
          <Text className="mt-0.5 text-xs text-mp-muted">{item.notes}</Text>
        ) : null}
      </View>
      <Text className="text-base font-semibold text-mp-forest">
        {formatMoney(Number(item.subtotalCents), currency)}
      </Text>
    </View>
  );
}

/**
 * The one order detail used by tracking, history and the table account:
 * each product with quantity × unit price and subtotal, then the total.
 */
export default function OrderSummary({ order, title, showStatus = true }) {
  const origin = orderOriginLabel(order);
  const currency = order.currency || 'USD';
  const shipping = Number(order.shippingCents || 0);
  return (
    <View className="rounded-2xl border border-mp-line bg-white px-4 pb-4 pt-3">
      {title || showStatus || origin ? (
        <View
          className="mb-1 flex-row flex-wrap items-center"
          style={{ gap: 8 }}
        >
          {title ? (
            <Text className="mr-auto text-lg font-bold text-mp-forest">
              {title}
            </Text>
          ) : null}
          {showStatus ? <StatusChip status={order.status} /> : null}
          {origin ? (
            <Text className="text-xs font-semibold text-mp-olive">
              {origin}
            </Text>
          ) : null}
        </View>
      ) : null}
      {(order.items || []).map((item) => (
        <ItemRow
          key={item.id || `${item.productId}-${item.quantity}`}
          item={item}
          currency={currency}
        />
      ))}
      {shipping > 0 ? (
        <View className="flex-row justify-between pt-3">
          <Text className="text-sm text-mp-muted">Envío</Text>
          <Text className="text-sm text-mp-forest">
            {formatMoney(shipping, currency)}
          </Text>
        </View>
      ) : null}
      <View className="mt-3 flex-row items-center justify-between">
        <Text className="text-base font-bold text-mp-forest">Total</Text>
        <Text className="text-xl font-bold text-mp-green">
          {formatMoney(Number(order.totalCents), currency)}
        </Text>
      </View>
    </View>
  );
}
