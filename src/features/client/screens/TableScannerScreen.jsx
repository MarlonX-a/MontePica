import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Stack, router, useFocusEffect } from 'expo-router';
import { Flashlight, FlashlightOff, ScanLine } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import useTableQrScanner from '@/features/client/hooks/useTableQrScanner';
import useVisitParticipation from '@/features/client/hooks/useVisitParticipation';
import VisitParticipationPanel from '@/features/client/components/VisitParticipationPanel';
import ManualTablePicker from '@/features/client/components/ManualTablePicker';
import { logoutUser } from '@/shared/api/apiClient';
import palette from '@/shared/theme/palette.json';

function TorchButton({ enabled, onToggle }) {
  const Icon = enabled ? FlashlightOff : Flashlight;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={enabled ? 'Apagar linterna' : 'Encender linterna'}
      onPress={onToggle}
      className="h-11 w-11 items-center justify-center rounded-full active:bg-mp-mist"
    >
      <Icon size={22} color={palette.green} />
    </Pressable>
  );
}

function ScanFrame() {
  return (
    <View className="h-[220px] w-[220px] items-center justify-center rounded-2xl border-2 border-white/80">
      <View className="h-[190px] w-[190px] rounded-xl border border-white/30" />
    </View>
  );
}

function ManualTableLink({ onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Elegir mi mesa sin QR"
      onPress={onPress}
      className="mt-4 min-h-[44px] justify-center self-center px-4"
    >
      <Text className="text-sm font-bold text-white underline">¿No puedes escanear? Elige tu mesa</Text>
    </Pressable>
  );
}

function PermissionMessage({ permission, onRequest, onManual }) {
  const canAskAgain = permission?.canAskAgain ?? true;
  return (
    <View className="flex-1 items-center justify-center bg-mp-forest px-8">
      <ScanLine size={40} color={palette.white} />
      <Text className="mt-3 text-center text-lg font-bold text-white">
        Necesitamos acceso a tu cámara
      </Text>
      <Text className="mt-2 text-center text-sm leading-5 text-white/70">
        Usa la cámara para escanear el código QR ubicado en tu mesa.
      </Text>
      {canAskAgain ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Permitir cámara"
          onPress={onRequest}
          className="mt-6 min-h-[44px] justify-center rounded-xl bg-mp-green px-6"
        >
          <Text className="font-bold text-white">Permitir cámara</Text>
        </Pressable>
      ) : (
        <Text className="mt-6 text-center text-sm text-white/70">
          Activa el permiso de cámara desde la configuración de tu dispositivo.
        </Text>
      )}
      <ManualTableLink onPress={onManual} />
    </View>
  );
}

function ResultPanel({
  scanner,
  participation,
  cameraError,
  onContinue,
  onRetryCamera,
}) {
  if (cameraError) {
    return (
      <View className="rounded-[24px] bg-mp-cream p-5">
        <Text accessibilityRole="alert" className="text-sm text-mp-green">
          {cameraError}
        </Text>
        <ActionButton label="Reintentar cámara" onPress={onRetryCamera} />
      </View>
    );
  }
  if (scanner.status === 'resolving') {
    return (
      <View className="items-center rounded-[24px] bg-mp-cream p-6">
        <ActivityIndicator color={palette.green} />
        <Text className="mt-3 text-sm font-semibold text-mp-forest">
          Consultando mesa…
        </Text>
      </View>
    );
  }
  if (scanner.status === 'resolved' && scanner.table) {
    return (
      <VisitParticipationPanel
        key={scanner.table.visitId}
        scanner={scanner}
        participation={participation}
        onContinue={onContinue}
        onRewards={() => router.push({ pathname: '/rewards', params: { visitId: scanner.table.visitId } })}
      />
    );
  }
  if (scanner.status === 'error') {
    return (
      <View className="rounded-[24px] bg-mp-cream p-5">
        <Text
          accessibilityRole="alert"
          className="text-sm leading-5 text-mp-green"
        >
          {scanner.error}
        </Text>
        {scanner.errorStatus === 401 ? (
          <ActionButton
            label="Volver a iniciar sesión"
            onPress={async () => {
              await logoutUser();
            }}
          />
        ) : null}
        {!scanner.errorStatus || scanner.errorStatus >= 500 ? (
          <ActionButton label="Reintentar consulta" onPress={scanner.retry} />
        ) : null}
        <ActionButton
          label="Escanear otro QR"
          secondary
          onPress={scanner.scanAnother}
        />
      </View>
    );
  }
  return (
    <View className="items-center rounded-[24px] bg-mp-cream p-6">
      <Text className="text-xs font-semibold tracking-wide text-mp-muted">
        BUSCANDO QR
      </Text>
      <Text className="mt-2 text-center text-base font-bold text-mp-forest">
        Alinea el código QR dentro del marco
      </Text>
      <Text className="mt-1 text-center text-xs leading-5 text-mp-muted">
        La cámara validará la mesa.
      </Text>
    </View>
  );
}

function ActionButton({ label, onPress, secondary = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={`mt-3 min-h-11 items-center justify-center rounded-xl px-4 ${secondary ? 'bg-mp-sand' : 'bg-mp-green'}`}
    >
      <Text
        className={`text-xs font-semibold ${secondary ? 'text-mp-green' : 'text-white'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function TableScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [focused, setFocused] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [cameraKey, setCameraKey] = useState(0);
  const [manualMode, setManualMode] = useState(false);
  const scanner = useTableQrScanner();
  const participation = useVisitParticipation(
    focused ? scanner.table?.visitId : null,
    scanner.clearAfterContinue,
  );

  useFocusEffect(
    useCallback(() => {
      scanner.activate();
      setFocused(true);
      return () => {
        setFocused(false);
        setTorchEnabled(false);
        scanner.cancel();
      };
    }, [scanner.activate, scanner.cancel]),
  );

  useEffect(() => {
    requestPermission().catch(() => {
      setCameraError('No se pudo solicitar acceso a la cámara.');
    });
  }, [requestPermission]);

  function requestCameraPermission() {
    requestPermission().catch(() => {
      setCameraError('No se pudo solicitar acceso a la cámara.');
    });
  }

  function continueToMenu() {
    if (scanner.status !== 'resolved' || !scanner.table) return;
    const { tableCode, visitId } = scanner.table;
    scanner.clearAfterContinue();
    router.push({
      pathname: '/menu',
      params: { service: 'dine-in', table: tableCode, visitId },
    });
  }

  if (manualMode) {
    return (
      <SafeAreaView edges={['left', 'right', 'bottom']} className="flex-1 bg-mp-forest">
        <StatusBar style="light" />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20 }}>
          {scanner.status === 'resolved' && scanner.table ? (
            <ResultPanel
              scanner={scanner}
              participation={participation}
              cameraError=""
              onContinue={continueToMenu}
              onRetryCamera={() => {}}
            />
          ) : (
            <ManualTablePicker
              onSelect={scanner.selectTable}
              onBack={() => {
                setManualMode(false);
                scanner.scanAnother();
              }}
            />
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!permission?.granted) {
    return (
      <SafeAreaView edges={['left', 'right', 'bottom']} className="flex-1 bg-mp-forest">
        <StatusBar style="light" />
        {cameraError ? (
          <Text
            accessibilityRole="alert"
            className="px-8 text-center text-sm text-mp-rose"
          >
            {cameraError}
          </Text>
        ) : null}
        <PermissionMessage
          permission={permission}
          onRequest={requestCameraPermission}
          onManual={() => setManualMode(true)}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} className="flex-1 bg-mp-forest">
      <StatusBar style="light" />
      <View className="flex-1 bg-mp-forest">
        <Stack.Screen
          options={{
            headerRight: () => (
              <TorchButton
                enabled={torchEnabled}
                onToggle={() => setTorchEnabled((enabled) => !enabled)}
              />
            ),
          }}
        />
        <View className="relative flex-1 overflow-hidden">
          {focused && !cameraError ? (
            <CameraView
              key={cameraKey}
              style={{ flex: 1 }}
              facing="back"
              enableTorch={torchEnabled}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={
                scanner.status === 'scanning'
                  ? (result) => void scanner.resolve(result.data)
                  : undefined
              }
              onMountError={({ message }) => {
                setCameraError(message || 'No se pudo iniciar la cámara.');
              }}
            />
          ) : null}
          {!cameraError ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: 'rgba(0, 0, 0, 0.2)' },
              ]}
              className="items-center justify-center px-5"
            >
              <ScanFrame />
              <Text className="mt-5 text-center text-sm text-white">
                {scanner.status === 'resolving'
                  ? 'Validando código QR…'
                  : 'Apunta al código QR de tu mesa.'}
              </Text>
            </View>
          ) : null}
        </View>
        <ScrollView
          style={{ maxHeight: '60%' }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: 16,
            paddingTop: 12,
          }}
        >
          {scanner.status === 'scanning' || cameraError ? (
            <ManualTableLink onPress={() => setManualMode(true)} />
          ) : null}
          <ResultPanel
            scanner={scanner}
            participation={participation}
            cameraError={cameraError}
            onContinue={continueToMenu}
            onRetryCamera={() => {
              setCameraError('');
              setCameraKey((key) => key + 1);
            }}
          />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
