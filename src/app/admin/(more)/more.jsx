import AccountScreen from '@/features/account/screens/AccountScreen';
import useAdminMoreSections from '@/features/admin/hooks/useAdminMoreSections';

export default function AdminMoreRoute() {
  return <AccountScreen sections={useAdminMoreSections()} />;
}
