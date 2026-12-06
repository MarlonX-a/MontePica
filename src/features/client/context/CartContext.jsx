import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import * as Crypto from 'expo-crypto';

const CartContext = createContext(null);

function makeItemKey(item) {
  return JSON.stringify([
    item.product.id,
    item.spice || '',
    item.note || '',
    item.service || '',
    item.table || '',
    item.visitId || '',
  ]);
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState([]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [pendingSubmissions, setPendingSubmissions] = useState({});
  const pendingRef = useRef({});

  const getPendingOrderSubmission = useCallback((service) => pendingRef.current[service], []);
  const updateSubmission = useCallback((service, submission) => {
    const next = { ...pendingRef.current, [service]: submission };
    pendingRef.current = next;
    setPendingSubmissions(next);
  }, []);
  const isSendingOrder = useCallback(() =>
    Object.values(pendingRef.current).some((submission) => submission?.status === 'sending'), []);

  const addToCart = useCallback((item) => {
    if (getPendingOrderSubmission(item.service)) return false;
    const key = makeItemKey(item);
    setCartItems((current) => {
      const existing = current.find((cartItem) => cartItem.key === key);
      if (existing) {
        return current.map((cartItem) => cartItem.key === key
          ? { ...cartItem, quantity: cartItem.quantity + item.quantity }
          : cartItem);
      }
      return [...current, { ...item, key }];
    });
    return true;
  }, [getPendingOrderSubmission]);

  const updateCartQuantity = useCallback(({ key, service }, quantity) => {
    if (getPendingOrderSubmission(service)) return false;
    setCartItems((current) => quantity <= 0
      ? current.filter((item) => item.key !== key)
      : current.map((item) => item.key === key ? { ...item, quantity } : item));
    return true;
  }, [getPendingOrderSubmission]);

  const createPendingOrderSubmission = useCallback((service, visitId, payload, context = {}) => {
    if (getPendingOrderSubmission(service) || isSendingOrder()) return null;
    const pending = {
      visitId,
      payload,
      ...context,
      service,
      key: `order-${Crypto.randomUUID()}`,
      status: 'ready',
    };
    updateSubmission(service, pending);
    return pending;
  }, [getPendingOrderSubmission, isSendingOrder, updateSubmission]);

  const beginOrderSubmission = useCallback(({ service, key }) => {
    const current = getPendingOrderSubmission(service);
    if (!current || current.key !== key || isSendingOrder()) return null;
    const sending = { ...current, status: 'sending' };
    updateSubmission(service, sending);
    return sending;
  }, [getPendingOrderSubmission, isSendingOrder, updateSubmission]);

  const markOrderSubmissionUncertain = useCallback(({ service, key }) => {
    const current = getPendingOrderSubmission(service);
    if (!current || current.key !== key) return;
    updateSubmission(service, { ...current, status: 'uncertain' });
  }, [getPendingOrderSubmission, updateSubmission]);

  const releaseOrderSubmission = useCallback(({ service, key }) => {
    if (getPendingOrderSubmission(service)?.key !== key) return false;
    updateSubmission(service, null);
    return true;
  }, [getPendingOrderSubmission, updateSubmission]);

  const completeOrderSubmission = useCallback((submission) => {
    if (!releaseOrderSubmission(submission)) return false;
    setCartItems((current) => current.filter((item) => item.service !== submission.service));
    return true;
  }, [releaseOrderSubmission]);

  const getCartTotal = useCallback((items = cartItems) => items.reduce(
    (total, item) => total + Number(item.product.priceCents ?? 0) * item.quantity / 100,
    0,
  ), [cartItems]);

  const value = useMemo(() => ({
    cartItems,
    activeOrder,
    pendingSubmissions,
    addToCart,
    updateCartQuantity,
    getCartTotal,
    createPendingOrderSubmission,
    beginOrderSubmission,
    markOrderSubmissionUncertain,
    releaseOrderSubmission,
    completeOrderSubmission,
    getPendingOrderSubmission,
    setActiveOrder,
  }), [activeOrder, addToCart, beginOrderSubmission, cartItems, completeOrderSubmission,
    createPendingOrderSubmission, getCartTotal, getPendingOrderSubmission, markOrderSubmissionUncertain,
    pendingSubmissions, releaseOrderSubmission, updateCartQuantity]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('useCart debe usarse dentro de CartProvider.');
  return cart;
}
