import { Alert, Modal, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { Badge, Button } from '@/features/admin/components/AdminUI';
import palette from '@/shared/theme/palette.json';
import { formatMoney } from '@/shared/format/formatMoney';

function Field({ label, value, onChangeText, keyboardType = 'default', multiline = false, maxLength, editable }) {
  return <View className="mb-4">
    <Text className="mb-2 text-xs font-medium text-mp-ink">{label}</Text>
    <TextInput
      accessibilityLabel={label}
      value={value}
      onChangeText={onChangeText}
      keyboardType={keyboardType}
      multiline={multiline}
      maxLength={maxLength}
      editable={editable}
      className={`rounded-xl border border-mp-line bg-white px-4 py-3 text-sm text-mp-forest ${multiline ? 'min-h-24' : 'min-h-12'}`}
    />
  </View>;
}

export default function DeliverySettingsPanel({ model }) {
  const settings = model.settings;
  const canEdit = model.canConfigure;
  const locked = model.saving || model.preflighting || Boolean(model.uncertain);

  function confirmSave() {
    if (model.versionChanged) {
      Alert.alert(
        'La configuración cambió',
        '¿Confirmas crear una nueva versión usando los valores que tienes en el formulario?',
        [{ text: 'Seguir revisando', style: 'cancel' }, { text: 'Crear versión', onPress: () => void model.save(true) }],
      );
      return;
    }
    Alert.alert(
      'Guardar configuración',
      'Se creará una nueva versión. Las solicitudes pendientes conservarán su versión y podrían dejar de cumplir las condiciones actuales para ser aprobadas.',
      [{ text: 'Cancelar', style: 'cancel' }, { text: 'Guardar', onPress: () => void model.save() }],
    );
  }

  return <>
    <View className="mb-4 rounded-2xl bg-white p-4">
      <View className="mb-3 flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <Text className="text-base font-bold text-mp-forest">Configuración de domicilios</Text>
        </View>
        {settings ? <Badge tone={settings.enabled ? 'success' : 'neutral'}>{settings.enabled ? 'Habilitado' : 'Deshabilitado'}</Badge> : null}
      </View>
      {model.loading ? <Text className="text-xs text-mp-muted">Cargando configuración…</Text> : null}
      {!model.loading && settings ? <>
        <Text className="text-xs leading-5 text-mp-muted">Cobertura: {settings.coverageDescription || 'Sin zona definida'}</Text>
        <Text className="mt-1 text-xs text-mp-muted">Tarifa: {formatMoney(settings.shippingFeeCents, settings.currency)}</Text>
        <Text className="mt-1 text-xs text-mp-muted">Plazo para comprobante: {Math.floor(settings.receiptSubmissionSeconds / 60)} min</Text>
      </> : null}
      {model.error ? <Text accessibilityRole="alert" className="mt-3 text-xs text-mp-red">{model.error}</Text> : null}
      {model.notice ? <Text className="mt-3 text-xs text-mp-flag">{model.notice}</Text> : null}
      {model.uncertain ? <>
        <Text className="mt-3 text-xs leading-5 text-mp-red">El resultado del guardado no está confirmado. Consulta la versión actual o reintenta exactamente el mismo cambio con su clave original.</Text>
        <View className="mt-3 gap-2">
          <Button secondary onPress={model.reconcile}>Consultar configuración</Button>
          <Button onPress={model.retry}>Reintentar mismo guardado</Button>
        </View>
      </> : null}
      <View className="mt-3 flex-row gap-2">
        {settings && !model.saving ? <View className="flex-1"><Button secondary onPress={() => void model.load(true)}>{model.loading ? 'Actualizando…' : 'Actualizar'}</Button></View> : null}
        {model.error && !settings ? <View className="flex-1"><Button secondary onPress={() => void model.load(true)}>Reintentar consulta</Button></View> : null}
        {canEdit && settings && !model.uncertain ? <View className="flex-1"><Button onPress={() => void model.openEditor()}>Editar configuración</Button></View> : null}
        {canEdit && !settings && model.error ? <View className="flex-1"><Button onPress={() => void model.openEditor()}>Abrir editor e intentar</Button></View> : null}
      </View>
      {!canEdit ? <Text className="mt-2 text-xs text-mp-muted">Tu cuenta puede consultar esta configuración, pero no editarla.</Text> : null}
    </View>

    <Modal visible={model.editorOpen} transparent animationType="slide" onRequestClose={model.closeEditor}>
      <SafeAreaView className="flex-1 justify-center bg-black/40 px-4 py-6">
        <View className="max-h-[90%] w-full max-w-[520px] self-center rounded-3xl bg-mp-cream p-5">
          <View className="mb-4 flex-row items-center justify-between">
            <View>
              <Text accessibilityRole="header" className="text-lg font-bold text-mp-forest">Editar domicilios</Text>
              {model.baselineVersion ? <Text className="mt-1 text-xs text-mp-muted">Partiendo de la versión {model.baselineVersion}</Text> : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Cerrar editor" disabled={model.saving || model.preflighting} onPress={model.closeEditor} className="h-11 w-11 items-center justify-center rounded-full bg-white"><X size={22} color={palette.green} /></Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            {model.editorLoading ? <Text className="py-8 text-center text-xs text-mp-muted">Consultando configuración actual…</Text> : null}
            {!model.editorLoading && !model.form ? <>
              {model.error ? <Text accessibilityRole="alert" className="mb-3 text-xs text-mp-red">{model.error}</Text> : null}
              <Button secondary onPress={() => void model.openEditor()}>Reintentar carga</Button>
            </> : null}
            {model.form ? <>
              <View className="mb-4 flex-row items-center justify-between rounded-xl bg-white p-3">
                <View className="flex-1 pr-3">
                  <Text className="text-xs font-medium text-mp-ink">Servicio habilitado</Text>
                  <Text className="mt-1 text-xs text-mp-muted">Permite crear nuevas solicitudes de domicilio.</Text>
                </View>
                <Switch value={model.form.enabled} onValueChange={(value) => model.changeField('enabled', value)} disabled={locked} trackColor={{ false: palette.line, true: palette.line }} thumbColor={model.form.enabled ? palette.green : palette.sand} />
              </View>
              <Field label="Descripción de cobertura (1 a 500 caracteres)" value={model.form.coverageDescription} onChangeText={(value) => model.changeField('coverageDescription', value)} multiline maxLength={500} editable={!locked} />
              <Field label="Tarifa de envío (USD)" value={model.form.shippingFee} onChangeText={(value) => model.changeField('shippingFee', value)} keyboardType="decimal-pad" editable={!locked} />
              <Field label="Plazo para enviar comprobante (segundos)" value={model.form.receiptSubmissionSeconds} onChangeText={(value) => model.changeField('receiptSubmissionSeconds', value)} keyboardType="number-pad" editable={!locked} />
              <Text className="-mt-2 mb-4 text-xs text-mp-muted">Entre 60 y 86400 segundos. La tarifa acepta hasta dos decimales.</Text>
              {model.versionChanged ? <Text className="mb-3 rounded-xl bg-mp-sand p-3 text-xs leading-5 text-mp-olive">{model.notice} Los valores escritos se conservaron. Revisa el formulario antes de confirmar.</Text> : null}
              {model.validationError ? <Text accessibilityRole="alert" className="mb-3 text-xs text-mp-red">{model.validationError}</Text> : null}
              {model.error ? <Text accessibilityRole="alert" className="mb-3 text-xs text-mp-red">{model.error}</Text> : null}
              <Button onPress={confirmSave}>{model.preflighting ? 'Verificando versión…' : model.saving ? 'Guardando…' : model.versionChanged ? 'Confirmar nueva versión' : 'Guardar configuración'}</Button>
            </> : null}
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  </>;
}
