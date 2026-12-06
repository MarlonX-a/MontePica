import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Minus, Plus, ReceiptText } from 'lucide-react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCart } from '@/features/client/context/CartContext';
import {
  formatOrderDate,
  getOrderStatusLabel,
} from '@/features/client/data/orderMapper';
import useClientOrders from '@/features/client/hooks/useClientOrders';
import { logoutUser } from '@/shared/api/apiClient';
import ProductImage from '@/features/client/components/ProductImage';
import DeliveryRequestPanel from '@/features/client/components/DeliveryRequestPanel';
import DeliveryReceiptPanel from '@/features/client/components/DeliveryReceiptPanel';
import AccountPaymentHistory from '@/features/client/components/AccountPaymentHistory';
import OrderLifecyclePanel from '@/features/client/components/OrderLifecyclePanel';
import palette from '@/shared/theme/palette.json';
import { countLabel } from '@/shared/text/countLabel';
import { formatMoney } from '@/shared/format/formatMoney';

function OrderDetail({ order, onUpdated, onClose, refreshOrders }) {
  return (
    <View className="mb-3 rounded-2xl border border-mp-line bg-white p-4">
      <Text className="text-sm font-bold text-mp-forest">Detalle · {getOrderStatusLabel(order.status)}</Text>
      {order.delivery ? (
        <>
          <Text className="mt-2 text-xs leading-5 text-mp-muted">
            {order.delivery.recipientName}{'\n'}{order.delivery.phone}{'\n'}{order.delivery.address}
            {'\n'}Envío: {formatMoney(order.shippingCents, order.currency)}
          </Text>
          <DeliveryReceiptPanel key={order.id} order={order} onUpdated={onUpdated} />
        </>
      ) : null}
      <OrderLifecyclePanel key={order.id} order={order} onUpdated={onUpdated} refreshOrders={refreshOrders} />
      <Pressable accessibilityRole="button" accessibilityLabel="Cerrar detalle" onPress={onClose} className="min-h-[44px] justify-center">
        <Text className="text-xs font-bold text-mp-green">Cerrar detalle</Text>
      </Pressable>
    </View>
  );
}

function getCartKind(items) {
  if (!items.length) return 'empty';

  const services = new Set(items.map((item) => item.service));
  if (services.size !== 1) return 'mixed';

  if (services.has('delivery')) return 'delivery';
  if (services.has('dine-in')) {
    const visitIds = new Set(items.map((item) => item.visitId));
    return visitIds.size === 1 && items[0].visitId ? 'dine-in' : 'invalid';
  }

  return 'invalid';
}

function firstParam(value) {
  return Array.isArray(value) ? value[0] : value;
}

function getSubmitLabel(cartKind, total, submitting) {
  if (submitting) return 'Enviando…';
  if (cartKind === 'dine-in') return `Enviar pedido · ${formatMoney(total)}`;
  return 'Revisa los productos del carrito';
}

function QuantityButton({ item, amount, disabled }) {
  const { updateCartQuantity } = useCart();
  const Icon = amount < 0 ? Minus : Plus;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${amount < 0 ? 'Disminuir' : 'Aumentar'} cantidad de ${item.product.name}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => updateCartQuantity(item, item.quantity + amount)}
      className="h-11 w-11 items-center justify-center rounded-lg bg-mp-sand"
    >
      <Icon size={16} color={disabled ? palette.line : palette.forest} />
    </Pressable>
  );
}

function CartItem({ item, locked }) {
  const { updateCartQuantity } = useCart();
  const unitPriceCents = Number(item.product.priceCents ?? 0);

  return (
    <View className="mb-3 rounded-2xl border border-mp-line bg-white p-3">
      <View className="flex-row items-start">
        <ProductImage
          image={item.product.image}
          label={item.product.name}
          category={item.product.category}
          className="mr-3 h-12 w-12 rounded-xl"
          iconSize={22}
        />
        <View className="flex-1">
          <View className="flex-row justify-between">
            <Text className="mr-2 flex-1 text-xs font-semibold text-mp-forest">
              {item.product.name}
            </Text>
            <Text className="text-xs font-bold text-mp-forest">
              {formatMoney(unitPriceCents * item.quantity)}
            </Text>
          </View>
          <Text className="mt-1 text-xs text-mp-muted">
            {item.spice ? `${item.spice} · ` : ''}
            {item.note || 'Sin nota para cocina'}
          </Text>
          <View className="mt-2 flex-row flex-wrap items-center gap-y-1">
            <QuantityButton item={item} amount={-1} disabled={locked} />
            <Text className="w-9 text-center text-xs font-semibold text-mp-ink">
              {item.quantity}
            </Text>
            <QuantityButton item={item} amount={1} disabled={locked} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Eliminar ${item.product.name} del carrito`}
              accessibilityState={{ disabled: locked }}
              disabled={locked}
              onPress={() => updateCartQuantity(item, 0)}
              className="min-h-11 justify-center px-3 disabled:opacity-50"
            >
              <Text className="text-xs font-semibold text-mp-flag">Eliminar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function ActionButton({ label, onPress, disabled = false, secondary = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`mt-3 min-h-11 items-center justify-center rounded-xl px-4 ${secondary ? 'border border-mp-line bg-white' : 'bg-mp-green'} ${disabled ? 'opacity-50' : ''}`}
    >
      <Text
        className={`text-xs font-bold ${secondary ? 'text-mp-forest' : 'text-white'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function getCartContextLabel(cartKind, items) {
  if (cartKind === 'dine-in') return `${items[0].table || 'Servicio en salón'} · ${countLabel(items.length, 'producto', 'productos')}`;
  if (cartKind === 'delivery') return `Domicilio · ${countLabel(items.length, 'producto', 'productos')}`;
  if (cartKind === 'mixed' || cartKind === 'invalid') {
    return 'Revisa el servicio y la visita de los productos del carrito.';
  }
  return 'Agrega productos para empezar';
}

function CartTotals({ total }) {
  return (
    <View className="rounded-2xl border border-mp-line bg-white p-4">
      <View className="flex-row justify-between">
        <Text className="text-xs text-mp-muted">Subtotal estimado</Text>
        <Text className="text-xs text-mp-ink">{formatMoney(total)}</Text>
      </View>
      <View className="mt-3 flex-row items-center justify-between border-t border-mp-line pt-3">
        <Text className="text-base font-bold text-mp-forest">Total estimado</Text>
        <Text className="text-xl font-bold text-mp-green">{formatMoney(total)}</Text>
      </View>
    </View>
  );
}

function CartServiceNotice({ cartKind }) {
  if (cartKind === 'dine-in') {
    return (
      <Text className="mt-3 text-xs leading-4 text-mp-muted">
        Para enviar el pedido, se comprobará que tu participación esté aprobada, la cuenta siga abierta y exista inventario disponible.
      </Text>
    );
  }
  if (cartKind === 'delivery') return null;
  if (cartKind === 'mixed' || cartKind === 'invalid') {
    return (
      <Text accessibilityRole="alert" className="mt-3 text-xs leading-5 text-mp-green">
        No se puede enviar un carrito que mezcle servicios o visitas. Quita los productos que no pertenezcan al mismo servicio y visita.
      </Text>
    );
  }
  return null;
}

function OrderSubmissionError({ ordersState, service }) {
  if (!ordersState.submitError || ordersState.submitErrorService !== service) return null;
  return (
    <View className="mt-3 rounded-xl bg-mp-rose px-3 py-3">
      <Text accessibilityRole="alert" className="text-xs leading-5 text-mp-red">
        {ordersState.submitError}
      </Text>
      {ordersState.submitErrorStatus === 401 ? (
        <ActionButton
          label="Volver a iniciar sesión"
          onPress={async () => {
            await logoutUser();
          }}
        />
      ) : null}
    </View>
  );
}

function PendingSubmissionNotice({ pendingSubmission, onRetry, submitting }) {
  if (!pendingSubmission) return null;
  const isSending = pendingSubmission.status === 'sending';
  return (
    <View className="mt-3 rounded-xl bg-mp-mist px-3 py-3">
      <Text className="text-xs font-semibold text-mp-forest">
        {isSending ? 'Enviando pedido…' : 'Resultado del envío sin confirmar'}
      </Text>
      <Text className="mt-1 text-xs leading-4 text-mp-muted">
        {isSending
          ? 'Espera la respuesta.'
          : 'Puedes reintentar. Se enviará el mismo pedido con la misma clave para evitar duplicados.'}
      </Text>
      {pendingSubmission.status === 'uncertain' ? (
        <ActionButton label="Reintentar el mismo pedido" onPress={onRetry} disabled={submitting} />
      ) : null}
    </View>
  );
}

function CartSubmitButton({ cartKind, total, submitting, items, onSubmit }) {
  return (
    <ActionButton
      label={getSubmitLabel(cartKind, total, submitting)}
      disabled={submitting || cartKind !== 'dine-in'}
      onPress={() => {
        if (cartKind === 'dine-in') void onSubmit(items);
      }}
    />
  );
}

function CartContents({ items, service, pendingSubmission, ordersState, cartKind, total, onSubmit, onRetry, onBackToMenu }) {
  if (!items.length) {
    return (
      <View className="items-center rounded-2xl border border-mp-line bg-white px-6 py-9">
        <ReceiptText size={40} color={palette.muted} />
        <Text className="mt-3 text-base font-bold text-mp-forest">Tu pedido está vacío</Text>
        <Text className="mt-1 text-center text-xs leading-5 text-mp-muted">
          Agrega ceviches o bebidas desde el menú para comenzar.
        </Text>
        <ActionButton label="Ver menú" onPress={onBackToMenu} />
      </View>
    );
  }
  const locked = Boolean(pendingSubmission);
  return (
    <>
      <View className="mb-4 rounded-xl bg-mp-mist px-3 py-3">
        <Text className="text-xs font-semibold text-mp-forest">El inventario se comprobará al enviar</Text>
        <Text className="mt-1 text-xs text-mp-forest">Se confirma la disponibilidad y se calcula el total final.</Text>
      </View>
      {items.map((item) => <CartItem key={item.key} item={item} locked={locked} />)}
      <CartTotals total={total} />
      <CartServiceNotice cartKind={cartKind} />
      <OrderSubmissionError ordersState={ordersState} service={service} />
      <PendingSubmissionNotice pendingSubmission={pendingSubmission} onRetry={onRetry} submitting={ordersState.submitting} />
      {!pendingSubmission && cartKind === 'dine-in' ? (
        <CartSubmitButton cartKind={cartKind} total={total} submitting={ordersState.submitting} items={items} onSubmit={onSubmit} />
      ) : null}
    </>
  );
}

function CartSection({ items, service, pendingSubmission, ordersState, total, onSubmit, onRetry, onBackToMenu }) {
  const cartKind = getCartKind(items);
  return (
    <View className="mb-6">
      <View className="mb-4">
        <Text className="text-2xl font-bold text-mp-forest">{service === 'delivery' ? 'Carrito a domicilio' : 'Carrito en salón'}</Text>
        <Text className="mt-1 text-xs text-mp-muted">{getCartContextLabel(cartKind, items)}</Text>
      </View>
      <CartContents
        items={items}
        service={service}
        pendingSubmission={pendingSubmission}
        ordersState={ordersState}
        cartKind={cartKind}
        total={total}
        onSubmit={onSubmit}
        onRetry={onRetry}
        onBackToMenu={onBackToMenu}
      />
    </View>
  );
}

function OrderCard({ order, onPress }) {
  const quantity = order.items.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0,
  );
  const shortId = order.id ? order.id.slice(0, 8).toUpperCase() : '—';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver detalle del pedido ${shortId}`}
      onPress={onPress}
      className="mb-3 rounded-2xl border border-mp-line bg-white p-4"
    >
      <View className="flex-row items-start justify-between">
        <View className="mr-3 flex-1">
          <Text className="text-xs font-semibold text-mp-muted">
            PEDIDO · {shortId}
          </Text>
          <Text className="mt-1 text-sm font-bold text-mp-forest">
            {getOrderStatusLabel(order.status)}
          </Text>
        </View>
        <Text className="text-sm font-bold text-mp-green">
          {formatMoney(order.totalCents, order.currency)}
        </Text>
      </View>
      <Text className="mt-2 text-xs text-mp-muted">
        {formatOrderDate(order.submittedAt)} · {countLabel(order.items.length, 'producto', 'productos')} ·{' '}
        {quantity} unidades
      </Text>
    </Pressable>
  );
}

function OrderHistory({ ordersState }) {
  return (
    <View className="mb-6">
      <View className="mb-3 flex-row items-center justify-between">
        <View>
          <Text className="text-lg font-bold text-mp-forest">
            {ordersState.modality === 'delivery' ? 'Pedidos a domicilio' : 'Pedidos del local'}
          </Text>
          <Text className="mt-0.5 text-xs text-mp-muted">
            {countLabel(ordersState.total, 'pedido registrado', 'pedidos registrados')}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Actualizar pedidos"
          disabled={
            ordersState.loading ||
            ordersState.refreshing ||
            ordersState.loadingMore
          }
          onPress={() => void ordersState.refresh()}
          className="min-h-[44px] justify-center rounded-lg border border-mp-line bg-white px-3"
        >
          <Text className="text-xs font-semibold text-mp-forest">
            {ordersState.refreshing ? 'Actualizando…' : 'Actualizar'}
          </Text>
        </Pressable>
      </View>
      <View className="mb-3 flex-row gap-2">
        {['local', 'delivery'].map((modality) => <Pressable key={modality} accessibilityRole="button" accessibilityLabel={modality === 'local' ? 'Pedidos del salón' : 'Pedidos a domicilio'} accessibilityState={{ selected: ordersState.modality === modality }} onPress={() => ordersState.changeModality(modality)} className={`min-h-[44px] justify-center rounded-full px-4 ${ordersState.modality === modality ? 'bg-mp-forest' : 'border border-mp-line bg-white'}`}><Text className={`text-xs ${ordersState.modality === modality ? 'text-white' : 'text-mp-muted'}`}>{modality === 'local' ? 'Salón' : 'Domicilio'}</Text></Pressable>)}
      </View>
      {ordersState.selectedOrder ? (
        <OrderDetail order={ordersState.selectedOrder} onUpdated={ordersState.setSelectedOrder}
          onClose={ordersState.closeOrderDetail} refreshOrders={ordersState.refresh}
        />
      ) : null}

      {ordersState.notice ? (
        <View className="mb-3 rounded-xl bg-mp-mist px-3 py-3">
          <Text
            accessibilityRole="alert"
            className="text-xs leading-5 text-mp-flag"
          >
            {ordersState.notice}
          </Text>
        </View>
      ) : null}

      {ordersState.loading ? (
        <View className="items-center rounded-2xl border border-mp-line bg-white px-5 py-7">
          <ActivityIndicator color={palette.green} />
          <Text className="mt-2 text-xs text-mp-muted">
            Consultando tus pedidos…
          </Text>
        </View>
      ) : null}

      {ordersState.loadError ? (
        <View className="rounded-2xl bg-mp-rose p-4">
          <Text
            accessibilityRole="alert"
            className="text-xs leading-5 text-mp-red"
          >
            {ordersState.loadError}
          </Text>
          {ordersState.loadErrorStatus === 401 ? (
            <ActionButton
              label="Volver a iniciar sesión"
              onPress={async () => {
                await logoutUser();
              }}
            />
          ) : (
            <ActionButton
              label="Reintentar consulta"
              secondary
              onPress={() => void ordersState.refresh()}
            />
          )}
        </View>
      ) : null}

      {!ordersState.loading &&
      !ordersState.loadError &&
      !ordersState.orders.length ? (
        <View className="rounded-2xl border border-mp-line bg-white px-5 py-7">
          <Text className="text-center text-xs text-mp-muted">
            {ordersState.modality === 'delivery'
              ? 'Todavía no tienes pedidos a domicilio.'
              : 'Todavía no tienes pedidos registrados en el local.'}
          </Text>
        </View>
      ) : null}

      {ordersState.orders.map((order) => (
        <OrderCard key={order.id} order={order} onPress={() => void ordersState.loadOrderDetail(order.id)} />
      ))}

      {ordersState.hasMore ? (
        <ActionButton
          label={
            ordersState.loadingMore ? 'Cargando…' : 'Ver pedidos anteriores'
          }
          secondary
          disabled={ordersState.loadingMore}
          onPress={() => void ordersState.loadMore()}
        />
      ) : null}
    </View>
  );
}

function CartServiceTabs({ service, dineInItems, deliveryItems }) {
  const tabs = [
    { value: 'dine-in', label: 'En salón', items: dineInItems },
    { value: 'delivery', label: 'A domicilio', items: deliveryItems },
  ];
  return (
    <View className="mb-4 flex-row gap-2">
      {tabs.map(({ value, label, items }) => {
        const selected = value === service;
        const count = items.reduce((sum, item) => sum + item.quantity, 0);
        return (
          <Pressable
            key={value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => router.setParams({ service: value })}
            className={`flex-1 items-center rounded-xl p-3 ${selected ? 'bg-mp-green' : 'bg-white'}`}
          >
            <Text className={`text-sm font-semibold ${selected ? 'text-white' : 'text-mp-forest'}`}>{label} ({count})</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function OrdersScreen() {
  const params = useLocalSearchParams();
  const { cartItems, pendingSubmissions, getCartTotal } = useCart();
  const ordersState = useClientOrders();
  const { closeOrderDetail } = ordersState;
  useFocusEffect(useCallback(() => closeOrderDetail, [closeOrderDetail]));
  const routeService = firstParam(params.service);
  const dineInItems = cartItems.filter((item) => item.service === 'dine-in');
  const deliveryItems = cartItems.filter((item) => item.service === 'delivery');
  const [initialService] = useState(() => dineInItems.length ? 'dine-in' : 'delivery');
  const service = routeService === 'dine-in' || routeService === 'delivery' ? routeService : initialService;
  const isDelivery = service === 'delivery';
  const selectedItems = isDelivery ? deliveryItems : dineInItems;
  const [deliveryOpened, setDeliveryOpened] = useState(isDelivery);
  useEffect(() => {
    if (isDelivery) setDeliveryOpened(true);
  }, [isDelivery]);

  function goToMenu() {
    if (isDelivery) {
      router.navigate({ pathname: '/menu', params: { service } });
      return;
    }
    const table = dineInItems[0]?.table || firstParam(params.table);
    const visitId = dineInItems[0]?.visitId || firstParam(params.visitId);
    if (!visitId) {
      router.navigate('/scan-table');
      return;
    }
    router.navigate({ pathname: '/menu', params: { service, table, visitId } });
  }

  return (
    <SafeAreaView edges={['left', 'right']} className="flex-1 bg-mp-cream">
      <View className="flex-1">
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: 24,
          }}
        >
          <CartServiceTabs service={service} dineInItems={dineInItems} deliveryItems={deliveryItems} />
          <CartSection
            items={selectedItems}
            service={service}
            pendingSubmission={pendingSubmissions[service]}
            ordersState={ordersState}
            total={getCartTotal(selectedItems)}
            onSubmit={ordersState.submitVisitOrder}
            onRetry={() => ordersState.retrySubmission(service)}
            onBackToMenu={goToMenu}
          />
          {isDelivery || deliveryOpened ? (
            <View style={isDelivery ? undefined : { display: 'none' }}>
              <DeliveryRequestPanel
                cartItems={deliveryItems}
                ordersState={ordersState}
                pendingSubmission={pendingSubmissions.delivery}
                noticeId={firstParam(params.noticeId)}
              />
            </View>
          ) : null}
          <OrderHistory ordersState={ordersState} />
          <AccountPaymentHistory />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
