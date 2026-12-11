import { Alert, Platform, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { KeyRound, LogOut } from 'lucide-react-native';
import AccountRow, { AccountSection } from '@/features/account/components/AccountRow';
import { logoutUser } from '@/shared/api/apiClient';
import useSession from '@/shared/session/useSession';
import { getInitials } from '@/shared/session/userDisplay';

const LOGOUT_MESSAGE = '¿Quieres cerrar tu sesión en este dispositivo?';

function confirmLogout() {
  // Alert.alert has no web implementation in react-native-web.
  if (Platform.OS === 'web') {
    if (window.confirm(LOGOUT_MESSAGE)) logoutUser();
    return;
  }
  Alert.alert('Cerrar sesión', LOGOUT_MESSAGE, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Cerrar sesión', style: 'destructive', onPress: () => logoutUser() },
  ]);
}

function ProfileCard({ user }) {
  const fullName = [user.name, user.lastName].filter(Boolean).join(' ');
  return (
    <View className="flex-row items-center rounded-2xl border border-mp-line bg-white p-4">
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="mr-4 h-16 w-16 items-center justify-center rounded-full bg-mp-green"
      >
        <Text className="text-2xl font-extrabold text-white">{getInitials(fullName)}</Text>
      </View>
      <View className="flex-1">
        <Text accessibilityRole="header" className="text-lg font-extrabold text-mp-forest">{fullName}</Text>
        <Text className="mt-0.5 text-sm text-mp-ink">{user.email}</Text>
        {user.phone ? <Text className="text-sm text-mp-ink">{user.phone}</Text> : null}
        {user.role?.name ? (
          <Text className="mt-2 self-start rounded-full bg-mp-mist px-3 py-1 text-xs font-bold text-mp-forest">
            {user.role.name}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export default function AccountScreen({ sections = [] }) {
  const { session } = useSession();
  const user = session?.user;
  if (!user) return null;

  return (
    <ScrollView
      className="flex-1 bg-mp-cream"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
    >
      <ProfileCard user={user} />
      {sections.map(({ title, items }) => (
        <AccountSection key={title} title={title}>
          {items.map(({ label, icon, href, badge }, index) => (
            <AccountRow
              key={href}
              label={label}
              icon={icon}
              badge={badge}
              last={index === items.length - 1}
              onPress={() => router.push(href)}
            />
          ))}
        </AccountSection>
      ))}
      <AccountSection title="Seguridad">
        <AccountRow
          label="Cambiar contraseña"
          icon={KeyRound}
          last
          onPress={() => router.push('/change-password')}
        />
      </AccountSection>
      <AccountSection>
        <AccountRow label="Cerrar sesión" icon={LogOut} destructive last onPress={confirmLogout} />
      </AccountSection>
    </ScrollView>
  );
}
