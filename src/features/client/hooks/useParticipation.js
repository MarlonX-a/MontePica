import { useCallback, useRef, useState } from 'react';
import * as Crypto from 'expo-crypto';
import {
  getMyParticipation,
  getParticipationError,
  leaveMyParticipation,
} from '@/features/client/api/participationApi';
import useLivePolling from '@/shared/hooks/useLivePolling';

const isUncertain = (error) => !error.response || error.response.status >= 500;

// Follows one participation live so the client sees the waiter's decision without reloading.
export default function useParticipation(participantId) {
  const [participant, setParticipant] = useState(null);
  const [error, setError] = useState('');
  const [leaving, setLeaving] = useState(false);
  const leaveOperation = useRef(null);

  const refresh = useCallback(async () => {
    if (!participantId) return;
    try {
      const found = await getMyParticipation(participantId);
      setParticipant(found);
      setError('');
    } catch (failure) {
      setError(getParticipationError(failure));
    }
  }, [participantId]);

  useLivePolling(refresh);

  const leave = useCallback(async () => {
    if (!participantId || leaving) return false;
    leaveOperation.current ??= `participation-leave-${Crypto.randomUUID()}`;
    setLeaving(true);
    setError('');
    try {
      const updated = await leaveMyParticipation(
        participantId,
        leaveOperation.current,
      );
      leaveOperation.current = null;
      setParticipant(updated);
      return true;
    } catch (failure) {
      if (!isUncertain(failure)) leaveOperation.current = null;
      setError(getParticipationError(failure));
      return false;
    } finally {
      setLeaving(false);
    }
  }, [leaving, participantId]);

  return { participant, error, leaving, refresh, leave };
}
