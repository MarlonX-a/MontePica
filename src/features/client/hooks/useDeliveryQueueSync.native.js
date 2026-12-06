import { useEffect } from 'react';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { canReachDeliveryServer, syncDelivery } from '@/features/client/data/deliveryQueue';

export default function useDeliveryQueueSync(accountId, generation) {
  useEffect(() => {
    if (!accountId) return undefined;
    const controller = new AbortController();
    const sync = () => void syncDelivery({ accountId, generation }, controller.signal);
    let reachable;
    const unsubscribe = NetInfo.addEventListener((state) => {
      const next = canReachDeliveryServer(state);
      if (next && !reachable) sync();
      reachable = next;
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    sync();
    return () => {
      controller.abort();
      unsubscribe();
      subscription.remove();
    };
  }, [accountId, generation]);
}
