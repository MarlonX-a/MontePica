import { Redirect } from 'expo-router';
import useSession, { getSessionDestination } from '@/shared/session/useSession';

export default function Index() {
  const { session } = useSession();
  const destination = getSessionDestination(session);
  return <Redirect href={destination ?? '/login'} />;
}
