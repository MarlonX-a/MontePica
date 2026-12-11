import { Pressable, Text, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { formatBusinessDate } from "@/features/admin/data/formatBusinessDate";
import { formatMoney } from "@/shared/format/formatMoney";
import { countLabel } from "@/shared/text/countLabel";
import palette from "@/shared/theme/palette.json";

const BAR_HEIGHT = 120;

export function SectionTitle({ children }) {
  return (
    <Text
      accessibilityRole="header"
      className="mb-2 mt-5 text-lg font-bold text-mp-forest"
    >
      {children}
    </Text>
  );
}

export function Headline({ summary }) {
  const { totals, currency, isLoss } = summary;
  return (
    <View className="rounded-2xl bg-white p-4">
      <Text className="text-sm text-mp-muted">
        {isLoss ? "Pérdida" : "Ganancia"}
      </Text>
      <Text
        className={`mt-1 text-2xl font-bold ${isLoss ? "text-mp-red" : "text-mp-forest"}`}
      >
        {formatMoney(totals.netCents, currency)}
      </Text>
      <View className="mt-4 flex-row gap-3 border-t border-mp-line pt-3">
        <View className="flex-1">
          <Text className="text-sm text-mp-muted">Ingresos</Text>
          <Text className="mt-1 text-lg font-semibold text-mp-green">
            {formatMoney(totals.incomeCents, currency)}
          </Text>
        </View>
        <View className="flex-1">
          <Text className="text-sm text-mp-muted">Gastos</Text>
          <Text className="mt-1 text-lg font-semibold text-mp-olive">
            {formatMoney(totals.expensesCents, currency)}
          </Text>
        </View>
      </View>
      <Text className="mt-3 text-sm text-mp-muted">
        {countLabel(totals.ordersCount, "pedido cobrado", "pedidos cobrados")}
        {totals.refundsCents
          ? ` · ${formatMoney(totals.refundsCents, currency)} devueltos`
          : ""}
      </Text>
    </View>
  );
}

function Bar({ ratio, className }) {
  return (
    <View
      className={`w-3 rounded-t ${className}`}
      style={{ height: Math.max(2, Math.round(ratio * BAR_HEIGHT)) }}
    />
  );
}

export function SeriesBars({ series, currency }) {
  return (
    <View className="rounded-2xl bg-white p-4">
      <View className="mb-3 flex-row gap-4">
        <View className="flex-row items-center gap-2">
          <View className="h-3 w-3 rounded bg-mp-green" />
          <Text className="text-sm text-mp-ink">Ingresos</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <View className="h-3 w-3 rounded bg-mp-olive" />
          <Text className="text-sm text-mp-ink">Gastos</Text>
        </View>
      </View>
      <View
        className="flex-row items-end justify-between"
        style={{ height: BAR_HEIGHT }}
      >
        {series.map((point) => (
          <View
            key={point.key}
            accessible
            accessibilityLabel={`${point.label}: ingresos ${formatMoney(point.incomeCents, currency)}, gastos ${formatMoney(point.expensesCents, currency)}`}
            className="flex-1 flex-row items-end justify-center gap-1"
          >
            <Bar ratio={point.incomeRatio} className="bg-mp-green" />
            <Bar ratio={point.expensesRatio} className="bg-mp-olive" />
          </View>
        ))}
      </View>
      <View className="mt-2 flex-row justify-between">
        {series.map((point) => (
          <Text
            key={point.key}
            numberOfLines={1}
            className="flex-1 text-center text-xs text-mp-muted"
          >
            {point.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

export function CategoryBreakdown({ categories, currency, onSeeAll }) {
  return (
    <View className="rounded-2xl bg-white p-4">
      {categories.length ? (
        categories.map((item) => (
          <View key={item.category} className="mb-3">
            <View className="flex-row justify-between gap-3">
              <Text className="text-sm text-mp-ink">{item.label}</Text>
              <Text className="text-sm font-semibold text-mp-forest">
                {formatMoney(item.amountCents, currency)}
              </Text>
            </View>
            <View className="mt-1 h-2 overflow-hidden rounded-full bg-mp-sand">
              <View
                className="h-2 rounded-full bg-mp-olive"
                style={{ width: `${Math.round(item.share * 100)}%` }}
              />
            </View>
          </View>
        ))
      ) : (
        <Text className="mb-3 text-sm text-mp-muted">
          Sin gastos en este período.
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ver y anular gastos"
        onPress={onSeeAll}
        className="min-h-11 flex-row items-center justify-between border-t border-mp-line pt-2"
      >
        <Text className="text-base font-semibold text-mp-green">
          Ver gastos
        </Text>
        <ChevronRight size={20} color={palette.green} />
      </Pressable>
    </View>
  );
}

export function TopProducts({ products, currency }) {
  if (!products.length) {
    return (
      <Text className="rounded-2xl bg-white p-4 text-sm text-mp-muted">
        Aún no hay ventas en este período.
      </Text>
    );
  }
  return (
    <View className="rounded-2xl bg-white px-4">
      {products.map((product, index) => (
        <View
          key={product.productId ?? product.name}
          className={`flex-row items-center gap-3 py-3 ${index ? "border-t border-mp-line" : ""}`}
        >
          <Text className="w-6 text-sm font-semibold text-mp-muted">
            {index + 1}
          </Text>
          <View className="flex-1">
            <Text numberOfLines={1} className="text-base text-mp-forest">
              {product.name}
            </Text>
            <Text className="text-sm text-mp-muted">
              {countLabel(product.quantity, "unidad", "unidades")}
            </Text>
          </View>
          <Text className="text-sm font-semibold text-mp-forest">
            {formatMoney(product.revenueCents, currency)}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function ExpenseRow({ expense, onPress }) {
  const detail = [formatBusinessDate(expense.date), expense.description]
    .filter(Boolean)
    .join(" · ");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${expense.categoryLabel}, ${formatMoney(expense.amountCents)}, ${detail}${expense.voided ? ", anulado" : ""}`}
      accessibilityHint={
        expense.voided ? undefined : "Abre la anulación del gasto"
      }
      disabled={expense.voided}
      onPress={onPress}
      className="mb-2 min-h-14 flex-row items-center gap-3 rounded-2xl bg-white px-4 py-3 active:bg-mp-mist"
    >
      <View className="flex-1">
        <Text
          className={`text-base font-semibold ${expense.voided ? "text-mp-muted line-through" : "text-mp-forest"}`}
        >
          {expense.categoryLabel}
        </Text>
        <Text numberOfLines={1} className="text-sm text-mp-muted">
          {detail}
        </Text>
        {expense.voided ? (
          <Text className="text-sm text-mp-muted">
            Anulado{expense.voidReason ? `: ${expense.voidReason}` : ""}
          </Text>
        ) : null}
      </View>
      <Text
        className={`text-base font-semibold ${expense.voided ? "text-mp-muted line-through" : "text-mp-forest"}`}
      >
        {formatMoney(expense.amountCents)}
      </Text>
    </Pressable>
  );
}

export function Notice({ children, tone = "info" }) {
  return (
    <Text
      accessibilityRole="alert"
      className={`mb-3 rounded-xl p-3 text-sm ${tone === "error" ? "bg-mp-rose text-mp-red" : "bg-mp-mist text-mp-forest"}`}
    >
      {children}
    </Text>
  );
}
