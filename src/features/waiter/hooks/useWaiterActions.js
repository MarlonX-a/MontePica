import { useCallback, useEffect, useRef, useState } from 'react';
import { refreshFloor } from '@/features/waiter/hooks/useFloor';
import {
  isUncertainResult,
  waiterErrorMessage,
} from '@/features/waiter/data/waiterErrors';

// Runs one waiter action at a time and keeps a single message on screen.
// After a confirmed write it refreshes the screen and the floor right away instead of waiting for the poll.
export default function useWaiterActions(reload) {
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState(null);
  const busyRef = useRef(false);
  const pendingRef = useRef(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(
    async (id, build) => {
      if (busyRef.current) return false;
      busyRef.current = true;
      setBusyId(id);
      setMessage(null);
      let operation = null;
      try {
        operation = await build();
        const result = await operation.send();
        pendingRef.current = null;
        const successText = operation.success(result);
        if (mounted.current) setMessage({ tone: 'success', text: successText });
        await Promise.allSettled([reload(), refreshFloor()]);
        // Resolves to the confirmation text so a modal can hand it to the screen below.
        return successText;
      } catch (error) {
        // Only a write that may have reached the server is offered again, with the same keys.
        const uncertain = operation !== null && isUncertainResult(error);
        pendingRef.current = uncertain ? { id, operation } : null;
        if (mounted.current) {
          setMessage({
            tone: 'error',
            text: uncertain
              ? `No se confirmó el resultado. ${waiterErrorMessage(error)}`
              : waiterErrorMessage(error, { notFound: operation?.notFound }),
            canRetry: uncertain,
          });
        }
        if (error?.response?.status === 409) void reload();
        return false;
      } finally {
        busyRef.current = false;
        if (mounted.current) setBusyId(null);
      }
    },
    [reload],
  );

  const retry = useCallback(() => {
    const pending = pendingRef.current;
    if (!pending) return Promise.resolve(false);
    return run(pending.id, () => pending.operation);
  }, [run]);

  return {
    busyId,
    isBusy: busyId !== null,
    message,
    run,
    retry,
    showMessage: setMessage,
  };
}
