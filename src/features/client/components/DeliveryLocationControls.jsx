import { Pressable, Text, View } from 'react-native';

export default function DeliveryLocationControls({ locationState, disabled }) {
  return <>
    <Text className="mb-2 text-xs leading-4 text-mp-muted">
      Si adjuntas tu ubicación, sus coordenadas se compartirán con el personal junto con esta solicitud. La dirección escrita sigue siendo obligatoria.
    </Text>
    {locationState.capturing ? <>
      <Text className="mb-2 text-xs text-mp-muted">Obteniendo ubicación…</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Cancelar captura" onPress={locationState.cancel} className="mb-3 min-h-[44px] justify-center self-start">
        <Text className="text-xs font-bold text-mp-green">Cancelar captura</Text>
      </Pressable>
    </> : null}
    {locationState.location ? <View className="mb-3 rounded-xl bg-white p-3">
      <Text className="text-xs font-semibold text-mp-flag">Ubicación adjunta</Text>
      <Text className="mt-1 text-xs text-mp-muted">
        {locationState.location.latitude.toFixed(5)}, {locationState.location.longitude.toFixed(5)}
      </Text>
      <View className="mt-2 flex-row gap-4">
        <Pressable accessibilityRole="button" accessibilityLabel="Actualizar ubicación" className="min-h-[44px] justify-center" disabled={disabled || locationState.capturing} onPress={() => void locationState.capture()}>
          <Text className="text-xs font-bold text-mp-green">Actualizar ubicación</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Quitar ubicación" className="min-h-[44px] justify-center" disabled={disabled} onPress={locationState.remove}>
          <Text className="text-xs font-bold text-mp-green">Quitar ubicación</Text>
        </Pressable>
      </View>
    </View> : <Pressable accessibilityRole="button" accessibilityLabel="Usar mi ubicación" disabled={disabled || locationState.capturing} onPress={() => void locationState.capture()} className="mb-3 min-h-[44px] justify-center self-start">
      <Text className="text-xs font-bold text-mp-green">Usar mi ubicación</Text>
    </Pressable>}
    {locationState.error ? <Text accessibilityRole="alert" className="mb-2 text-xs text-mp-red">
      {locationState.error}{locationState.location ? ' La ubicación anterior sigue adjunta.' : ''}
    </Text> : null}
  </>;
}
