import { useCallback, useRef, useState } from 'react';
import {
  createDeliveryOrder,
  createVisitOrder,
} from '@/features/client/api/ordersApi';
import { useCart } from '@/features/client/context/CartContext';
import {
  mapCartToOrderItems,
  mapCartToVisitOrder,
} from '@/features/client/data/orderMapper';
import {
  classifySubmitFailure,
  UNCERTAIN_SUBMIT_MESSAGE,
} from '@/features/client/data/submitFailure';
import { getCurrentUser } from '@/shared/session/sessionStore';

const clientIdOf = (user) => user?.clientId || user?.id || user?.userId;

/**
 * Sends the cart as one order. Success clears that cart and returns the order;
 * a failure leaves exactly one message with one action.
 */
export default function useOrderSubmission() {
  const {
    beginOrderSubmission,
    completeOrderSubmission,
    createPendingOrderSubmission,
    getPendingOrderSubmission,
    markOrderSubmissionUncertain,
    pendingSubmissions,
    releaseOrderSubmission,
  } = useCart();
  const [failure, setFailure] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const writeLock = useRef(false);

  const send = useCallback(
    async (pending) => {
      if (!pending || writeLock.current) return null;
      const submission = beginOrderSubmission(pending);
      if (!submission) return null;
      writeLock.current = true;
      setSubmitting(true);
      setFailure(null);
      try {
        const order =
          submission.service === 'delivery'
            ? await createDeliveryOrder(
                submission.requestId,
                submission.payload,
                submission.key,
              )
            : await createVisitOrder(
                submission.visitId,
                submission.payload,
                submission.key,
              );
        completeOrderSubmission(submission);
        return order;
      } catch (error) {
        const outcome = classifySubmitFailure(error);
        if (outcome.uncertain) markOrderSubmissionUncertain(submission);
        else releaseOrderSubmission(submission);
        setFailure({ ...outcome, service: submission.service });
        return null;
      } finally {
        writeLock.current = false;
        setSubmitting(false);
      }
    },
    [
      beginOrderSubmission,
      completeOrderSubmission,
      markOrderSubmissionUncertain,
      releaseOrderSubmission,
    ],
  );

  const rejectLocally = useCallback((service, message) => {
    setFailure({ uncertain: false, action: 'dismiss', message, service });
    return null;
  }, []);

  const submitDineIn = useCallback(
    (items) => {
      if (writeLock.current || getPendingOrderSubmission('dine-in'))
        return Promise.resolve(null);
      const mapped = mapCartToVisitOrder(items);
      if (mapped.error)
        return Promise.resolve(rejectLocally('dine-in', mapped.error));
      return send(
        createPendingOrderSubmission('dine-in', mapped.visitId, mapped.payload),
      );
    },
    [
      createPendingOrderSubmission,
      getPendingOrderSubmission,
      rejectLocally,
      send,
    ],
  );

  const submitDelivery = useCallback(
    (items, requestId) => {
      if (writeLock.current || getPendingOrderSubmission('delivery'))
        return Promise.resolve(null);
      const mapped = mapCartToOrderItems(items);
      if (mapped.error)
        return Promise.resolve(rejectLocally('delivery', mapped.error));
      const clientId = clientIdOf(getCurrentUser());
      return send(
        createPendingOrderSubmission('delivery', null, mapped.payload, {
          requestId,
          clientId,
        }),
      );
    },
    [
      createPendingOrderSubmission,
      getPendingOrderSubmission,
      rejectLocally,
      send,
    ],
  );

  const retry = useCallback(
    (service) => {
      const pending = getPendingOrderSubmission(service);
      if (pending?.status !== 'uncertain') return Promise.resolve(null);
      if (
        service === 'delivery' &&
        clientIdOf(getCurrentUser()) !== pending.clientId
      ) {
        return Promise.resolve(
          rejectLocally(
            service,
            'Este pedido pertenece a otra cuenta. Inicia sesión con esa cuenta para reintentarlo.',
          ),
        );
      }
      return send(pending);
    },
    [getPendingOrderSubmission, rejectLocally, send],
  );

  // The cart keeps an uncertain send across screens, so its message survives a remount.
  const failureFor = useCallback(
    (service) => {
      if (failure?.service === service) return failure;
      if (pendingSubmissions[service]?.status === 'uncertain') {
        return {
          uncertain: true,
          action: 'retry',
          message: UNCERTAIN_SUBMIT_MESSAGE,
          service,
        };
      }
      return null;
    },
    [failure, pendingSubmissions],
  );

  return {
    submitting:
      submitting ||
      Object.values(pendingSubmissions).some(
        (pending) => pending?.status === 'sending',
      ),
    failureFor,
    dismissFailure: () => setFailure(null),
    submitDineIn,
    submitDelivery,
    retry,
  };
}
