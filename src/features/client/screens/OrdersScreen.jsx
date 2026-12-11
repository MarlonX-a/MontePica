import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Minus, Plus, ShoppingBag } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import ActionButton from '@/features/client/components/ActionButton';
import DeliveryCheckout from '@/features/client/components/DeliveryCheckout';
import FailureMessage from '@/features/client/components/FailureMessage';
import ProductImage from '@/features/client/components/ProductImage';
import { useCart } from '@/features/client/context/CartContext';
import { SUBMIT_ACTION_LABELS } from '@/features/client/data/submitFailure';
import useOrderSubmission from '@/features/client/hooks/useOrderSubmission';
import { logoutUser } from '@/shared/api/apiClient';
import { formatMoney } from '@/shared/format/formatMoney';
import palette from '@/shared/theme/palette.json';

const SERVICES = [
  { value: 'dine-in', label: 'En la mesa' },
  { value: 'delivery', label: 'A domicilio' },
];
const firstParam = (value) => (Array.isArray(value) ? value[0] : value);
const unitPriceOf = (item) => Number(item.product.priceCents ?? 0);

function StepButton({ Icon, label, onPress, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`h-11 w-11 items-center justify-center rounded-xl bg-mp-sand ${disabled ? 'opacity-50' : ''}`}
    >
      <Icon size={18} color={palette.forest} />
    </Pressable>
  );
}

function CartLine({ item, locked }) {
  const { updateCartQuantity } = useCart();
  const name = item.product.name;
  const unitPrice = unitPriceOf(item);
  const detail = [item.spice, item.note].filter(Boolean).join(' · ');
  return (
    <View className="flex-row border-b border-mp-line py-3">
      <ProductImage
        image={item.product.image}
        label={name}
        category={item.product.category}
        className="mr-3 h-14 w-14 rounded-xl"
        iconSize={22}
      />
      <View className="flex-1">
        <View className="flex-row justify-between">
          <Text className="mr-2 flex-1 text-base font-semibold text-mp-forest">
            {name}
          </Text>
          <Text className="text-base font-semibold text-mp-forest">
            {formatMoney(unitPrice * item.quantity)}
          </Text>
        </View>
        <Text className="text-sm text-mp-muted">
          {formatMoney(unitPrice)} c/u
        </Text>
        {detail ? (
          <Text className="text-xs text-mp-muted">{detail}</Text>
        ) : null}
        <View className="mt-2 flex-row items-center">
          <StepButton
            Icon={Minus}
            label={`Quitar uno de ${name}`}
            disabled={locked}
            onPress={() => updateCartQuantity(item, item.quantity - 1)}
          />
          <Text
            accessibilityLabel={`${item.quantity} unidades`}
            className="w-10 text-center text-base font-bold text-mp-forest"
          >
            {item.quantity}
          </Text>
          <StepButton
            Icon={Plus}
            label={`Agregar uno de ${name}`}
            disabled={locked}
            onPress={() => updateCartQuantity(item, item.quantity + 1)}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Eliminar ${name} del carrito`}
            disabled={locked}
            onPress={() => updateCartQuantity(item, 0)}
            className="ml-auto min-h-11 justify-center px-2"
          >
            <Text className="text-sm font-semibold text-mp-red">Eliminar</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// Delivery shows its own breakdown (products, shipping, total), so it passes no total here.
function CartList({ items, total, locked }) {
  return (
    <View className="rounded-2xl border border-mp-line bg-white px-4 pb-4">
      {items.map((item) => (
        <CartLine key={item.key} item={item} locked={locked} />
      ))}
      {total == null ? null : (
        <View className="mt-3 flex-row items-center justify-between">
          <Text className="text-base font-bold text-mp-forest">Total</Text>
          <Text className="text-xl font-bold text-mp-green">
            {formatMoney(total)}
          </Text>
        </View>
      )}
    </View>
  );
}

function EmptyCart({ onMenu }) {
  return (
    <View className="items-center rounded-3xl border border-mp-line bg-white px-6 py-10">
      <ShoppingBag size={40} color={palette.muted} />
      <Text className="mt-3 text-lg font-bold text-mp-forest">
        Tu carrito está vacío
      </Text>
      <Text className="mt-1 text-center text-base text-mp-muted">
        Agrega ceviches o bebidas desde el menú.
      </Text>
      <ActionButton
        label="Ver menú"
        className="mt-5 self-stretch"
        onPress={onMenu}
      />
    </View>
  );
}

function ServiceTabs({ service, counts }) {
  return (
    <View
      accessibilityRole="tablist"
      className="mb-4 flex-row rounded-2xl bg-mp-sand p-1"
    >
      {SERVICES.map(({ value, label }) => {
        const selected = value === service;
        return (
          <Pressable
            key={value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => router.setParams({ service: value })}
            className={`min-h-11 flex-1 items-center justify-center rounded-xl ${selected ? 'bg-white' : ''}`}
          >
            <Text
              className={`text-sm ${selected ? 'font-bold text-mp-forest' : 'text-mp-muted'}`}
            >
              {label} ({counts[value]})
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function OrdersScreen() {
  const params = useLocalSearchParams();
  const { cartItems, pendingSubmissions, getCartTotal } = useCart();
  const submission = useOrderSubmission();
  const dineInItems = cartItems.filter((item) => item.service === 'dine-in');
  const deliveryItems = cartItems.filter((item) => item.service === 'delivery');
  const [initialService] = useState(() =>
    dineInItems.length ? 'dine-in' : 'delivery',
  );
  const routeService = firstParam(params.service);
  const service = ['dine-in', 'delivery'].includes(routeService)
    ? routeService
    : initialService;
  const items = service === 'delivery' ? deliveryItems : dineInItems;
  const total = getCartTotal(items);
  const pending = pendingSubmissions[service];
  const failure = submission.failureFor(service);
  const table = dineInItems[0]?.table || firstParam(params.table);
  const visitId = dineInItems[0]?.visitId || firstParam(params.visitId);
  const counts = {
    'dine-in': dineInItems.reduce((sum, item) => sum + item.quantity, 0),
    delivery: deliveryItems.reduce((sum, item) => sum + item.quantity, 0),
  };

  // Success leaves nothing behind: the cart is already empty, so only the tracking screen remains.
  const openTracking = (order) => {
    if (!order) return;
    router.replace({
      pathname: '/order/[id]',
      params: {
        id: order.id,
        ...(order.modality === 'delivery' ? {} : { table }),
      },
    });
  };

  const goToMenu = () => {
    if (service === 'dine-in' && visitId) {
      router.navigate({
        pathname: '/menu',
        params: { service, table, visitId },
      });
    } else if (service === 'dine-in') {
      router.navigate('/scan-table');
    } else {
      router.navigate({ pathname: '/menu', params: { service: 'delivery' } });
    }
  };

  const failureActions = {
    retry: () => void submission.retry(service).then(openTracking),
    login: () => void logoutUser(),
    dismiss: submission.dismissFailure,
  };
  const failureView = failure ? (
    <FailureMessage
      message={failure.message}
      actionLabel={SUBMIT_ACTION_LABELS[failure.action]}
      onAction={failureActions[failure.action]}
      busy={submission.submitting}
    />
  ) : null;

  return (
    <SafeAreaView edges={['left', 'right']} className="flex-1 bg-mp-cream">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 32,
        }}
      >
        {dineInItems.length && deliveryItems.length ? (
          <ServiceTabs service={service} counts={counts} />
        ) : null}
        {items.length ? (
          <View style={{ gap: 16 }}>
            <Text
              accessibilityRole="header"
              className="text-xl font-bold text-mp-forest"
            >
              {service === 'delivery'
                ? 'Tu pedido a domicilio'
                : `Tu pedido para ${table || 'tu mesa'}`}
            </Text>
            <CartList
              items={items}
              total={service === 'dine-in' ? total : null}
              locked={Boolean(pending)}
            />
            {service === 'delivery' ? (
              <DeliveryCheckout
                cartItems={items}
                submission={submission}
                pendingSubmission={pending}
                failureView={failureView}
                noticeId={firstParam(params.noticeId)}
                onOrderCreated={openTracking}
              />
            ) : (
              failureView || (
                <ActionButton
                  label={`Enviar pedido · ${formatMoney(total)}`}
                  busy={submission.submitting}
                  disabled={Boolean(pending)}
                  onPress={() =>
                    void submission.submitDineIn(items).then(openTracking)
                  }
                />
              )
            )}
          </View>
        ) : (
          <EmptyCart onMenu={goToMenu} />
        )}
        <ActionButton
          label="Ver mis pedidos"
          variant="quiet"
          className="mt-4"
          onPress={() => router.push('/history')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
