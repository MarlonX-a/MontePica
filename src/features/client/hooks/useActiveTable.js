import { useCallback, useState } from 'react';
import { getMyParticipations } from '@/features/client/api/participationApi';
import { pickActiveParticipation } from '@/features/client/data/tableParticipation';
import useLivePolling from '@/shared/hooks/useLivePolling';

// The newest pending or approved participation decides whether Home shows the table card.
export default function useActiveTable() {
  const [state, setState] = useState({ participant: null, checked: false });

  const refresh = useCallback(async () => {
    try {
      const page = await getMyParticipations(undefined, 1);
      setState({
        participant: pickActiveParticipation(page.items),
        checked: true,
      });
    } catch {
      // Home still offers both ways to order; the next tick retries.
      setState((current) => ({ ...current, checked: true }));
    }
  }, []);

  useLivePolling(refresh);

  return state;
}
