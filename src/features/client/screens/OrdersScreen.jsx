import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import BottomNavigation from '@/features/client/components/BottomNavigation';
import { useCart } from '@/features/client/context/CartContext';
import {
  formatOrderDate,
  formatOrderTotal,
  getOrderStatusLabel,
} from '@/features/client/data/orderMapper';
import useClientOrders from '@/features/client/hooks/useClientOrders';
import { logoutUser } from '@/shared/api/apiClient';
import DeliveryRequestPanel from '@/features/client/components/DeliveryRequestPanel';
import DeliveryReceiptPanel from '@/features/client/components/DeliveryReceiptPanel';
import AccountPaymentHistory from '@/features/client/components/AccountPaymentHistory';
import OrderLifecyclePanel from '@/features/client/components/OrderLifecyclePanel';

function OrderDetail({ order, onUpdated, onClose, refreshOrders }) {
  return (
    <View className="mb-3 rounded-2xl bg-white p-4">
      <Text className="text-sm font-bold text-[#332d28]">Detalle · {getOrderStatusLabel(order.status)}</Text>
      {order.delivery ? (
        <>
          <Text className="mt-2 text-xs leading-5 text-[#75695f]">
            {order.delivery.recipientName}{'\n'}{order.delivery.phone}{'\n'}{order.delivery.address}
            {'\n'}Envío: {formatOrderTotal(order.shippingCents, order.currency)}
          </Text>
          <DeliveryReceiptPanel key={order.id} order={order} onUpdated={onUpdated} />
        </>
      ) : null}
      <OrderLifecyclePanel key={order.id} order={order} onUpdated={onUpdated} refreshOrders={refreshOrders} />
      <Pressable accessibilityRole="button" onPress={onClose}>
        <Text className="mt-2 text-xs font-bold text-[#b7472a]">Cerrar detalle</Text>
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
  if (cartKind === 'dine-in') return `Enviar pedido · $${total.toFixed(2)}`;
  return 'Revisa los productos del carrito';
}

function QuantityButton({ item, amount, disabled, onChange }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${amount < 0 ? 'Disminuir' : 'Aumentar'} cantidad de ${item.product.name}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => onChange(item, item.quantity + amount)}
      className={`h-8 w-8 items-center justify-center rounded-lg ${disabled ? 'bg-[#f4eee5]' : 'bg-[#f5e7d5]'}`}
    >
      <Text
        className={`text-base font-bold ${disabled ? 'text-[#c6b9aa]' : 'text-[#8e3b27]'}`}
      >
        {amount < 0 ? '−' : '+'}
      </Text>
    </Pressable>
  );
}

function CartItem({ item, locked }) {
  const { updateCartQuantity } = useCart();
  const unitPrice = Number(item.product.priceCents ?? 0) / 100;

  return (
    <View className="mb-3 rounded-2xl bg-white p-3">
      <View className="flex-row items-start">
        <View className="mr-3 h-12 w-12 items-center justify-center rounded-xl bg-[#fff0e7]">
          <Text className="text-2xl">{item.product.icon}</Text>
        </View>
        <View className="flex-1">
          <View className="flex-row justify-between">
            <Text className="mr-2 flex-1 text-xs font-semibold text-[#332d28]">
              {item.product.name}
            </Text>
            <Text className="text-xs font-bold text-[#332d28]">
              ${(unitPrice * item.quantity).toFixed(2)}
            </Text>
          </View>
          <Text className="mt-1 text-[10px] text-[#8b8178]">
            {item.spice ? `${item.spice} · ` : ''}
            {item.note || 'Sin nota para cocina'}
          </Text>
          <View className="mt-2 flex-row flex-wrap items-center justify-between gap-x-2">
            <View className="flex-row items-center">
              <QuantityButton item={item} amount={-1} disabled={locked} onChange={updateCartQuantity} />
              <Text className="w-9 text-center text-xs font-semibold text-[#514941]">
                {item.quantity}
              </Text>
              <QuantityButton item={item} amount={1} disabled={locked} onChange={updateCartQuantity} />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Eliminar ${item.product.name} del carrito`}
              accessibilityState={{ disabled: locked }}
              disabled={locked}
              onPress={() => updateCartQuantity(item, 0)}
              className="min-h-11 justify-center px-2"
            >
              <Text className={locked ? 'text-xs font-semibold text-[#8b8178]' : 'text-xs font-semibold text-[#b7472a]'}>
                Eliminar
              </Text>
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
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`mt-3 min-h-11 items-center justify-center rounded-xl px-4 ${secondary ? 'border border-[#eadfd2] bg-white' : 'bg-[#b7472a]'} ${disabled ? 'opacity-50' : ''}`}
    >
      <Text
        className={`text-xs font-bold ${secondary ? 'text-[#a85431]' : 'text-white'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function getCartContextLabel(cartKind, items) {
  if (cartKind === 'dine-in') return `${items[0].table || 'Servicio en salón'} · ${items.length} productos`;
  if (cartKind === 'delivery') return `Domicilio · ${items.length} productos`;
  if (cartKind === 'mixed' || cartKind === 'invalid') {
    return 'Revisa el servicio y la visita de los productos del carrito.';
  }
  return 'Agrega productos para empezar';
}

function CartTotals({ total }) {
  return (
    <View className="rounded-2xl bg-white p-4">
      <View className="flex-row justify-between">
        <Text className="text-xs text-[#8b8178]">Subtotal estimado</Text>
        <Text className="text-xs text-[#514941]">${total.toFixed(2)}</Text>
      </View>
      <View className="mt-3 flex-row items-center justify-between border-t border-[#f0e6dc] pt-3">
        <Text className="text-base font-bold text-[#332d28]">Total estimado</Text>
        <Text className="text-xl font-bold text-[#b7472a]">${total.toFixed(2)}</Text>
      </View>
    </View>
  );
}

function CartServiceNotice({ cartKind }) {
  if (cartKind === 'dine-in') {
    return (
      <Text className="mt-3 text-[10px] leading-4 text-[#81766d]">
        Para enviar el pedido, el backend comprobará que tu participación esté aprobada, la cuenta siga abierta y exista inventario disponible.
      </Text>
    );
  }
  if (cartKind === 'delivery') return null;
  if (cartKind === 'mixed' || cartKind === 'invalid') {
    return (
      <Text accessibilityRole="alert" className="mt-3 text-xs leading-5 text-[#b7472a]">
        No se puede enviar un carrito que mezcle servicios o visitas. Quita los productos que no pertenezcan al mismo servicio y visita.
      </Text>
    );
  }
  return null;
}

function OrderSubmissionError({ ordersState, service }) {
  if (!ordersState.submitError || ordersState.submitErrorService !== service) return null;
  return (
    <View className="mt-3 rounded-xl bg-[#fde7e3] px-3 py-3">
      <Text accessibilityRole="alert" className="text-xs leading-5 text-[#a83224]">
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
    <View className="mt-3 rounded-xl bg-[#fff0e7] px-3 py-3">
      <Text className="text-[11px] font-semibold text-[#a85431]">
        {isSending ? 'Enviando pedido…' : 'Resultado del envío sin confirmar'}
      </Text>
      <Text className="mt-1 text-[10px] leading-4 text-[#75695f]">
        {isSending
          ? 'Espera la respuesta del servidor.'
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
      <View className="items-center rounded-2xl bg-white px-6 py-9">
        <Text className="text-4xl">🛒</Text>
        <Text className="mt-3 text-base font-bold text-[#332d28]">Tu pedido está vacío</Text>
        <Text className="mt-1 text-center text-xs leading-5 text-[#8b8178]">
          Agrega ceviches o bebidas desde el menú para comenzar.
        </Text>
        <ActionButton label="Ver menú" onPress={onBackToMenu} />
      </View>
    );
  }
  const locked = Boolean(pendingSubmission);
  return (
    <>
      <View className="mb-4 rounded-xl bg-[#fff0e7] px-3 py-3">
        <Text className="text-[11px] font-semibold text-[#a85431]">El inventario se comprobará al enviar</Text>
        <Text className="mt-1 text-[10px] text-[#a85431]">El servidor confirma disponibilidad y calcula el total final.</Text>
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
        <Text className="text-2xl font-bold text-[#332d28]">{service === 'delivery' ? 'Carrito a domicilio' : 'Carrito en salón'}</Text>
        <Text className="mt-1 text-[11px] text-[#8b8178]">{getCartContextLabel(cartKind, items)}</Text>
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
    <Pressable onPress={onPress} className="mb-3 rounded-2xl bg-white p-4">
      <View className="flex-row items-start justify-between">
        <View className="mr-3 flex-1">
          <Text className="text-[10px] font-semibold text-[#8b8178]">
            PEDIDO · {shortId}
          </Text>
          <Text className="mt-1 text-sm font-bold text-[#332d28]">
            {getOrderStatusLabel(order.status)}
          </Text>
        </View>
        <Text className="text-sm font-bold text-[#b7472a]">
          {formatOrderTotal(order.totalCents, order.currency)}
        </Text>
      </View>
      <Text className="mt-2 text-[10px] text-[#8b8178]">
        {formatOrderDate(order.submittedAt)} · {order.items.length} productos ·{' '}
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
          <Text className="text-lg font-bold text-[#332d28]">
            {ordersState.modality === 'delivery' ? 'Pedidos a domicilio' : 'Pedidos del local'}
          </Text>
          <Text className="mt-0.5 text-[10px] text-[#8b8178]">
            {ordersState.total} pedidos registrados por el servidor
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
          className="rounded-lg bg-white px-3 py-2"
        >
          <Text className="text-[10px] font-semibold text-[#a85431]">
            {ordersState.refreshing ? 'Actualizando…' : 'Actualizar'}
          </Text>
        </Pressable>
      </View>
      <View className="mb-3 flex-row gap-2">
        {['local', 'delivery'].map((modality) => <Pressable key={modality} onPress={() => ordersState.changeModality(modality)} className={`rounded-full px-3 py-2 ${ordersState.modality === modality ? 'bg-[#8e3b27]' : 'bg-white'}`}><Text className={`text-[10px] ${ordersState.modality === modality ? 'text-white' : 'text-[#70665e]'}`}>{modality === 'local' ? 'Salón' : 'Domicilio'}</Text></Pressable>)}
      </View>
      {ordersState.selectedOrder ? (
        <OrderDetail order={ordersState.selectedOrder} onUpdated={ordersState.setSelectedOrder}
          onClose={ordersState.closeOrderDetail} refreshOrders={ordersState.refresh}
        />
      ) : null}

      {ordersState.notice ? (
        <View className="mb-3 rounded-xl bg-[#e4efe2] px-3 py-3">
          <Text
            accessibilityRole="alert"
            className="text-xs leading-5 text-[#547353]"
          >
            {ordersState.notice}
          </Text>
        </View>
      ) : null}

      {ordersState.loading ? (
        <View className="items-center rounded-2xl bg-white px-5 py-7">
          <ActivityIndicator color="#b7472a" />
          <Text className="mt-2 text-xs text-[#8b8178]">
            Consultando tus pedidos…
          </Text>
        </View>
      ) : null}

      {ordersState.loadError ? (
        <View className="rounded-2xl bg-[#fde7e3] p-4">
          <Text
            accessibilityRole="alert"
            className="text-xs leading-5 text-[#a83224]"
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
        <View className="rounded-2xl bg-white px-5 py-7">
          <Text className="text-center text-xs text-[#8b8178]">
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
            className={`flex-1 items-center rounded-xl p-3 ${selected ? 'bg-[#24543a]' : 'bg-white'}`}
          >
            <Text className={`text-sm font-semibold ${selected ? 'text-white' : 'text-[#514941]'}`}>{label} ({count})</Text>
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
  const [initialService] = useState(() => (dineInItems.length ? 'dine-in' : 'delivery'));
  const service = routeService === 'delivery' || routeService === 'dine-in' ? routeService : initialService;
  const isDelivery = service === 'delivery';
  const selectedItems = isDelivery ? deliveryItems : dineInItems;
  const [deliveryOpened, setDeliveryOpened] = useState(isDelivery);
  useEffect(() => {
    if (isDelivery) setDeliveryOpened(true);
  }, [isDelivery]);

  function goToMenu() {
    if (isDelivery) {
      router.replace({ pathname: '/menu', params: { service } });
      return;
    }
    const table = dineInItems[0]?.table || firstParam(params.table);
    const visitId = dineInItems[0]?.visitId || firstParam(params.visitId);
    if (!visitId) {
      router.push('/scan-table');
      return;
    }
    router.replace({ pathname: '/menu', params: { service, table, visitId } });
  }

  return (
    <SafeAreaView className="flex-1 bg-[#fff8ef]">
      <View className="flex-1">
        <ScrollView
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
        <BottomNavigation
          activeTab="orders"
          onTabPress={(tab) => {
            if (tab === 'home') router.replace('/home');
            if (tab === 'menu') goToMenu();
            if (tab === 'profile') router.navigate('/profile');
          }}
        />
      </View>
    </SafeAreaView>
  );
}
