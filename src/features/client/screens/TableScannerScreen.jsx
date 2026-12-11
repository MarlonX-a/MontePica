import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Stack, router, useFocusEffect } from 'expo-router';
import { Flashlight, FlashlightOff, ScanLine } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import ActionButton from '@/features/client/components/ActionButton';
import FailureMessage from '@/features/client/components/FailureMessage';
import TablePicker from '@/features/client/components/TablePicker';
import { tableLabel } from '@/features/client/data/tableParticipation';
import useTableEntry from '@/features/client/hooks/useTableEntry';
import { logoutUser } from '@/shared/api/apiClient';
import { getCurrentUser } from '@/shared/session/sessionStore';
import palette from '@/shared/theme/palette.json';

const CAMERA_ERROR = 'No se pudo abrir la cámara. Elige tu mesa de la lista.';

function TorchButton({ enabled, onToggle }) {
  const Icon = enabled ? FlashlightOff : Flashlight;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={enabled ? 'Apagar linterna' : 'Encender linterna'}
      onPress={onToggle}
      className="h-11 w-11 items-center justify-center rounded-full"
    >
      <Icon size={22} color={palette.green} />
    </Pressable>
  );
}

// Name prefilled with the account name, one primary action; the same form for QR and list.
function JoinForm({ entry, onJoined }) {
  const [alias, setAlias] = useState(getCurrentUser()?.name ?? '');
  const join = async () => {
    const participant = await entry.join(alias);
    if (participant) onJoined(participant);
  };
  const label = entry.uncertain
    ? 'Reintentar'
    : `Pedir ingreso a ${entry.table.tableCode}`;
  return (
    <View style={{ gap: 10 }}>
      <TextInput
        accessibilityLabel="Tu nombre para la mesa"
        placeholder="Tu nombre"
        placeholderTextColor={palette.muted}
        value={alias}
        onChangeText={setAlias}
        editable={!entry.joining && !entry.uncertain}
        maxLength={80}
        autoComplete="name"
        textContentType="name"
        returnKeyType="send"
        onSubmitEditing={() => void join()}
        className="h-12 rounded-2xl border border-mp-line bg-white px-4 text-base text-mp-forest"
      />
      {entry.error ? (
        <FailureMessage
          message={entry.error}
          actionLabel={
            entry.errorStatus === 401 ? 'Volver a iniciar sesión' : undefined
          }
          onAction={() => void logoutUser()}
        />
      ) : null}
      <ActionButton
        label={label}
        busy={entry.joining}
        onPress={() => void join()}
      />
    </View>
  );
}

function ManualStep({ entry, onJoined }) {
  return (
    <View className="flex-1">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 20, gap: 16 }}
      >
        <View>
          <Text
            accessibilityRole="header"
            className="text-xl font-bold text-mp-forest"
          >
            Elige tu mesa
          </Text>
          <Text className="mt-1 text-base text-mp-muted">
            Busca el código impreso en tu mesa.
          </Text>
        </View>
        <TablePicker
          selectedId={entry.table?.tableId}
          disabled={entry.joining || entry.uncertain}
          onSelect={entry.chooseTable}
        />
        <ActionButton
          label="Escanear el QR"
          variant="secondary"
          disabled={entry.joining}
          onPress={entry.scanAgain}
        />
      </ScrollView>
      {entry.table ? (
        <View className="border-t border-mp-line bg-mp-cream px-5 pb-2 pt-4">
          <JoinForm
            key={entry.table.tableId}
            entry={entry}
            onJoined={onJoined}
          />
        </View>
      ) : null}
    </View>
  );
}

function QrNameStep({ entry, onJoined }) {
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: 20, gap: 16 }}
    >
      <View>
        <Text className="text-sm font-semibold text-mp-muted">
          Vas a pedir en
        </Text>
        <Text
          accessibilityRole="header"
          className="text-2xl font-bold text-mp-forest"
        >
          {tableLabel(entry.table.tableCode)}
        </Text>
        <Text className="mt-1 text-base text-mp-muted">
          El mesero confirmará que estás ahí.
        </Text>
      </View>
      <JoinForm entry={entry} onJoined={onJoined} />
      <ActionButton
        label="Elegir otra mesa"
        variant="quiet"
        disabled={entry.joining}
        onPress={entry.openList}
      />
    </ScrollView>
  );
}

function PermissionRequest({ permission, onRequest, onManual }) {
  const canAskAgain = permission?.canAskAgain ?? true;
  return (
    <View className="flex-1 justify-center px-6" style={{ gap: 12 }}>
      <ScanLine size={40} color={palette.green} />
      <Text className="text-xl font-bold text-mp-forest">
        Escanea el QR de tu mesa
      </Text>
      <Text className="text-base leading-6 text-mp-muted">
        {canAskAgain
          ? 'Necesitamos la cámara para leer el código de tu mesa.'
          : 'Activa la cámara en los ajustes del teléfono o elige tu mesa de la lista.'}
      </Text>
      {canAskAgain ? (
        <ActionButton label="Permitir cámara" onPress={onRequest} />
      ) : null}
      <ActionButton
        label="Elegir mi mesa de la lista"
        variant="secondary"
        onPress={onManual}
      />
    </View>
  );
}

function CameraStep({ entry, torchEnabled, focused, onCameraError }) {
  const scanning = entry.step === 'scan';
  return (
    <View className="flex-1">
      <View className="relative flex-1 overflow-hidden bg-mp-forest">
        {focused ? (
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            enableTorch={torchEnabled}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={
              scanning
                ? (result) => void entry.resolveQr(result.data)
                : undefined
            }
            onMountError={onCameraError}
          />
        ) : null}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: 'rgba(0, 0, 0, 0.25)' },
          ]}
          className="items-center justify-center px-6"
        >
          <View className="h-[220px] w-[220px] rounded-3xl border-2 border-white/90" />
          <Text className="mt-5 text-center text-base font-semibold text-white">
            {entry.step === 'resolving'
              ? 'Buscando tu mesa…'
              : 'Apunta al QR de tu mesa'}
          </Text>
          {entry.step === 'resolving' ? (
            <ActivityIndicator className="mt-3" color={palette.white} />
          ) : null}
        </View>
      </View>
      <View className="bg-mp-cream px-5 pb-2 pt-4" style={{ gap: 10 }}>
        {entry.step === 'scanError' ? (
          <FailureMessage
            message={entry.error}
            actionLabel="Escanear de nuevo"
            onAction={entry.scanAgain}
          />
        ) : null}
        <ActionButton
          label="¿No puedes escanear? Elige tu mesa"
          variant="secondary"
          accessibilityLabel="Elegir mi mesa de la lista"
          onPress={entry.openList}
        />
      </View>
    </View>
  );
}

export default function TableScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [focused, setFocused] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);
  const entry = useTableEntry();
  const { reset } = entry;

  // Leaving the screen drops the scanned token and any half-finished step.
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
        setTorchEnabled(false);
        reset('scan');
      };
    }, [reset]),
  );

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission().catch(() => setCameraFailed(true));
    }
  }, [permission, requestPermission]);

  const onJoined = (participant) =>
    router.replace({
      pathname: '/table-status',
      params: {
        participantId: participant.id,
        tableCode: participant.tableCode ?? '',
      },
    });

  const showCamera = ['scan', 'resolving', 'scanError'].includes(entry.step);
  const cameraReady = permission?.granted && !cameraFailed;
  const torchButton = () => (
    <TorchButton
      enabled={torchEnabled}
      onToggle={() => setTorchEnabled((enabled) => !enabled)}
    />
  );

  let content = null;
  if (showCamera && cameraReady) {
    content = (
      <CameraStep
        entry={entry}
        torchEnabled={torchEnabled}
        focused={focused}
        onCameraError={() => setCameraFailed(true)}
      />
    );
  } else if (showCamera && cameraFailed) {
    content = (
      <View className="flex-1 justify-center px-6">
        <FailureMessage
          message={CAMERA_ERROR}
          actionLabel="Elegir mi mesa"
          onAction={entry.openList}
        />
      </View>
    );
  } else if (showCamera) {
    content = (
      <PermissionRequest
        permission={permission}
        onRequest={() => requestPermission().catch(() => setCameraFailed(true))}
        onManual={entry.openList}
      />
    );
  } else if (entry.step === 'list') {
    content = <ManualStep entry={entry} onJoined={onJoined} />;
  } else if (entry.step === 'name') {
    content = <QrNameStep entry={entry} onJoined={onJoined} />;
  }

  return (
    <SafeAreaView
      edges={['left', 'right', 'bottom']}
      className="flex-1 bg-mp-cream"
    >
      <StatusBar style="dark" />
      <Stack.Screen
        options={{
          headerRight: showCamera && cameraReady ? torchButton : undefined,
        }}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        {content}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
