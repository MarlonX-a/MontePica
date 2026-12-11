import { useCallback, useRef, useState } from 'react';
import {
  Contact,
  CreditCard,
  Package,
  Star,
  Truck,
  UserCog,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react-native';
import { getAttentionCounts } from '@/features/admin/api/attentionCountsApi';
import { getAdminMoreSections } from '@/features/admin/data/adminMoreLinks';
import useLivePolling from '@/shared/hooks/useLivePolling';
import useSession from '@/shared/session/useSession';

const icons = {
  operations: Wallet,
  billing: CreditCard,
  deliveries: Truck,
  inventory: Package,
  products: UtensilsCrossed,
  clients: Contact,
  users: UserCog,
  rewards: Star,
};

// Más groups secondary screens; the badges keep pending work visible from here too.
export default function useAdminMoreSections() {
  const { session } = useSession();
  const permissions = session?.user?.permissions;
  const [badges, setBadges] = useState({});
  const request = useRef(null);

  const loadBadges = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const counts = await getAttentionCounts(
      permissions || [],
      {},
      controller.signal,
    );
    if (controller.signal.aborted) return;
    setBadges({
      billing: (counts.dueAccounts || 0) + (counts.pendingCancellations || 0),
      deliveries:
        (counts.pendingDeliveries || 0) + (counts.pendingTransfers || 0),
    });
  }, [permissions]);
  useLivePolling(loadBadges);

  return getAdminMoreSections(permissions, badges).map(({ title, items }) => ({
    title,
    items: items.map(({ key, label, href, badge }) => ({
      label,
      href,
      badge,
      icon: icons[key],
    })),
  }));
}
