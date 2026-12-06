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
  const [pendingSubmission, setPendingSubmission] = useState(null);
  const pendingRef = useRef(null);

  const addToCart = useCallback((item) => {
    if (pendingRef.current) return false;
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
  }, []);

  const updateCartQuantity = useCallback((key, quantity) => {
    if (pendingRef.current) return false;
    setCartItems((current) => quantity <= 0
      ? current.filter((item) => item.key !== key)
      : current.map((item) => item.key === key ? { ...item, quantity } : item));
    return true;
  }, []);

  const createPendingOrderSubmission = useCallback((visitId, payload, context = {}) => {
    if (pendingRef.current) return null;
    const pending = {
      visitId,
      payload,
      ...context,
      key: `order-${Crypto.randomUUID()}`,
      status: 'ready',
    };
    pendingRef.current = pending;
    setPendingSubmission(pending);
    return pending;
  }, []);

  const beginOrderSubmission = useCallback((key) => {
    const current = pendingRef.current;
    if (!current || current.key !== key || current.status === 'sending') return null;
    const sending = { ...current, status: 'sending' };
    pendingRef.current = sending;
    setPendingSubmission(sending);
    return sending;
  }, []);

  const updatePending = useCallback((key, status) => {
    const current = pendingRef.current;
    if (!current || current.key !== key) return;
    const updated = { ...current, status };
    pendingRef.current = updated;
    setPendingSubmission(updated);
  }, []);

  const releaseOrderSubmission = useCallback((key) => {
    if (pendingRef.current?.key !== key) return;
    pendingRef.current = null;
    setPendingSubmission(null);
  }, []);

  const completeOrderSubmission = useCallback((key) => {
    if (pendingRef.current?.key !== key) return false;
    pendingRef.current = null;
    setPendingSubmission(null);
    setCartItems([]);
    return true;
  }, []);

  const getCartTotal = useCallback((items = cartItems) => items.reduce(
    (total, item) => total + Number(item.product.priceCents ?? 0) * item.quantity / 100,
    0,
  ), [cartItems]);

  const value = useMemo(() => ({
    cartItems,
    activeOrder,
    pendingSubmission,
    addToCart,
    updateCartQuantity,
    getCartTotal,
    createPendingOrderSubmission,
    beginOrderSubmission,
    markOrderSubmissionUncertain: (key) => updatePending(key, 'uncertain'),
    releaseOrderSubmission,
    completeOrderSubmission,
    getPendingOrderSubmission: () => pendingRef.current,
    setActiveOrder,
  }), [activeOrder, addToCart, beginOrderSubmission, cartItems, completeOrderSubmission,
    createPendingOrderSubmission, getCartTotal, pendingSubmission, releaseOrderSubmission,
    updateCartQuantity, updatePending]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('useCart debe usarse dentro de CartProvider.');
  return cart;
}
