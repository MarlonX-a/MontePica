import { Star } from 'lucide-react-native';
import AccountScreen from '@/features/account/screens/AccountScreen';

const sections = [
  {
    title: 'Mis beneficios',
    items: [{ label: 'Mis puntos', icon: Star, href: '/rewards' }],
  },
];

export default function ClientAccountRoute() {
  return <AccountScreen sections={sections} />;
}
