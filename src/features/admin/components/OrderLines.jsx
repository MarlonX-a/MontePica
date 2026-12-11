import { Text, View } from 'react-native';

// Rows come from `orderLineRows` and `accountAmountRows` (data/billingMapper.js), so every
// admin screen shows products and totals the same way.
export function OrderLines({ rows }) {
  if (!rows.length)
    return <Text className="text-sm text-mp-muted">Sin productos.</Text>;
  return (
    <View>
      {rows.map((row, index) => (
        <View
          key={row.key}
          accessible
          accessibilityLabel={`${row.name}, ${row.detail}, ${row.subtotal}`}
          className={`flex-row items-start gap-3 py-2 ${index ? 'border-t border-mp-line' : ''}`}
        >
          <View className="flex-1">
            <Text className="text-base text-mp-forest">{row.name}</Text>
            <Text className="text-sm text-mp-muted">{row.detail}</Text>
            {row.note ? (
              <Text className="text-sm text-mp-ink">Nota: {row.note}</Text>
            ) : null}
          </View>
          <Text className="text-base font-semibold text-mp-forest">
            {row.subtotal}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function AmountSummary({ rows }) {
  return (
    <View className="mt-2 border-t border-mp-line pt-2">
      {rows.map((row) => (
        <View
          key={row.label}
          className={`flex-row items-center justify-between py-1 ${row.highlight ? 'mt-1 rounded-xl bg-mp-mist px-3 py-2' : ''}`}
        >
          <Text
            className={
              row.highlight
                ? 'text-base font-bold text-mp-forest'
                : 'text-sm text-mp-ink'
            }
          >
            {row.label}
          </Text>
          <Text
            className={
              row.highlight
                ? 'text-lg font-bold text-mp-forest'
                : 'text-sm font-semibold text-mp-forest'
            }
          >
            {row.value}
          </Text>
        </View>
      ))}
    </View>
  );
}
