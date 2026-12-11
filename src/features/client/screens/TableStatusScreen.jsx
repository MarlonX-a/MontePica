import { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CircleCheck, Clock3, CircleX } from 'lucide-react-native';
import ActionButton from '@/features/client/components/ActionButton';
import FailureMessage from '@/features/client/components/FailureMessage';
import {
  dineInMenuParams,
  participationView,
  tablePhrase,
} from '@/features/client/data/tableParticipation';
import useParticipation from '@/features/client/hooks/useParticipation';
import palette from '@/shared/theme/palette.json';

const firstParam = (value) => (Array.isArray(value) ? value[0] : value);

function confirmCancel(onConfirm) {
  const title = '¿Cancelar tu solicitud?';
  const message = 'El mesero ya no verá tu pedido de ingreso a esta mesa.';
  if (Platform.OS === 'web') {
    if (globalThis.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Seguir esperando', style: 'cancel' },
    { text: 'Cancelar solicitud', style: 'destructive', onPress: onConfirm },
  ]);
}

function StatusCard({ Icon, iconColor, title, children }) {
  return (
    <View className="items-center rounded-3xl border border-mp-line bg-white px-6 py-8">
      <Icon size={44} color={iconColor} />
      <Text
        accessibilityRole="header"
        className="mt-4 text-center text-xl font-bold text-mp-forest"
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function TableStatusScreen() {
  const params = useLocalSearchParams();
  const participantId = firstParam(params.participantId);
  const { participant, error, leaving, leave } =
    useParticipation(participantId);
  const tableCode = participant?.tableCode || firstParam(params.tableCode);
  const table = tablePhrase(tableCode);
  const view = participationView(participant);
  const movedToMenu = useRef(false);

  // Approval moves the client straight to the menu; the home stack goes back to its root.
  useEffect(() => {
    if (view !== 'approved' || movedToMenu.current) return;
    movedToMenu.current = true;
    if (router.canDismiss()) router.dismissAll();
    router.navigate({
      pathname: '/menu',
      params: dineInMenuParams({ ...participant, tableCode }),
    });
  }, [participant, tableCode, view]);

  const chooseAgain = () => router.replace('/scan-table');
  const goHome = () =>
    router.canDismiss() ? router.dismissAll() : router.replace('/home');

  return (
    <SafeAreaView
      edges={['left', 'right', 'bottom']}
      className="flex-1 bg-mp-cream"
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 20, gap: 16 }}
      >
        {view === 'loading' ? (
          error ? (
            <FailureMessage
              message={`${error} Lo intentaremos de nuevo en unos segundos.`}
            />
          ) : (
            <View className="items-center py-10">
              <ActivityIndicator color={palette.green} />
              <Text className="mt-3 text-base text-mp-muted">
                Consultando tu mesa…
              </Text>
            </View>
          )
        ) : null}

        {view === 'waiting' ? (
          <>
            <StatusCard
              Icon={Clock3}
              iconColor={palette.olive}
              title={`El mesero confirmará que estás en ${table}`}
            >
              <ActivityIndicator className="mt-4" color={palette.green} />
              <Text
                accessibilityLiveRegion="polite"
                className="mt-3 text-center text-base leading-6 text-mp-muted"
              >
                Te llevaremos al menú apenas confirme. Puedes dejar esta
                pantalla abierta.
              </Text>
            </StatusCard>
            {error ? <FailureMessage message={error} /> : null}
            <ActionButton
              label="Ver el menú mientras esperas"
              variant="quiet"
              onPress={() =>
                router.navigate({
                  pathname: '/menu',
                  params: dineInMenuParams({ ...participant, tableCode }),
                })
              }
            />
            <ActionButton
              label="Cancelar solicitud"
              variant="quiet"
              busy={leaving}
              onPress={() => confirmCancel(() => void leave())}
            />
          </>
        ) : null}

        {view === 'approved' ? (
          <StatusCard
            Icon={CircleCheck}
            iconColor={palette.flag}
            title={`¡Listo! Ya estás en ${table}`}
          >
            <ActionButton
              label="Ver menú"
              className="mt-6 self-stretch"
              onPress={() =>
                router.navigate({
                  pathname: '/menu',
                  params: dineInMenuParams({ ...participant, tableCode }),
                })
              }
            />
          </StatusCard>
        ) : null}

        {view === 'rejected' ? (
          <StatusCard
            Icon={CircleX}
            iconColor={palette.red}
            title="El mesero no confirmó tu ingreso"
          >
            <Text className="mt-3 text-center text-base leading-6 text-mp-muted">
              {participant.rejectionReason ||
                'Revisa el código de tu mesa y vuelve a intentarlo.'}
            </Text>
            <ActionButton
              label="Elegir mi mesa otra vez"
              className="mt-6 self-stretch"
              onPress={chooseAgain}
            />
          </StatusCard>
        ) : null}

        {view === 'ended' ? (
          <StatusCard
            Icon={CircleX}
            iconColor={palette.muted}
            title="Tu solicitud ya no está activa"
          >
            <ActionButton
              label="Volver al inicio"
              className="mt-6 self-stretch"
              onPress={goHome}
            />
          </StatusCard>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
