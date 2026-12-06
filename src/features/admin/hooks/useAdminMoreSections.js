import { CreditCard, Star, Truck, Users } from 'lucide-react-native';
import { getAdminMoreLinks } from '@/features/admin/data/adminMoreLinks';
import useSession from '@/shared/session/useSession';

const icons = { users: Users, billing: CreditCard, deliveries: Truck, rewards: Star };

export default function useAdminMoreSections() {
  const { session } = useSession();
  const links = getAdminMoreLinks(session?.user?.permissions);
  return [{
    title: 'Administración',
    items: links.map(({ key, label, href }) => ({ label, href, icon: icons[key] })),
  }];
}
