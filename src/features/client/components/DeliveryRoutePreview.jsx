import { Linking, Pressable, Text, View } from 'react-native';
import { getRestaurantLocation } from '@/features/client/api/routingApi';
import useDeliveryRoute from '@/features/client/hooks/useDeliveryRoute';
import DeliveryRouteMap from '@/features/client/components/DeliveryRouteMap';

const formatNumber = new Intl.NumberFormat('es-EC', { maximumFractionDigits: 1 });
const restaurantLocation = getRestaurantLocation();

function AttributionLink({ url, children }) {
  const openLink = async () => {
    try {
      await Linking.openURL(url);
    } catch {
      // The route remains available if the device cannot open the link.
    }
  };

  return <Text accessibilityRole="link" className="underline" onPress={openLink}>{children}</Text>;
}

export default function DeliveryRoutePreview({ destination, disabled }) {
  const origin = restaurantLocation;
  const { route, loading, error, calculate } = useDeliveryRoute(origin, destination);
  let actionLabel = error ? 'Reintentar cálculo' : 'Calcular trayecto';
  if (loading) actionLabel = 'Calculando trayecto…';
  if (!origin) return <Text className="mb-3 text-xs text-[#75695f]">Falta configurar la ubicación del local para calcular el trayecto.</Text>;

  return (
    <View className="mb-3 rounded-xl border border-[#eadfd2] bg-white p-3">
      <Text className="text-xs leading-5 text-[#514941]">
        Al calcular el trayecto, se comparten las coordenadas del local y tu ubicación adjunta con FOSSGIS. Su servidor registra la consulta.
      </Text>
      {route ? (
        <>
          <View className="my-2" accessibilityLiveRegion="polite">
            <Text className="text-sm font-semibold text-[#24543a]">Distancia por carretera: {formatNumber.format(route.distanceKm)} km</Text>
            <Text className="text-sm text-[#514941]">Tiempo estimado de conducción: {formatNumber.format(route.durationMinutes)} min</Text>
          </View>
          <DeliveryRouteMap origin={origin} destination={destination} coordinates={route.coordinates} />
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: disabled || loading, busy: loading }}
          disabled={disabled || loading}
          onPress={() => void calculate()}
          className="mt-2 self-start rounded-lg bg-[#24543a] px-3 py-2 disabled:opacity-60"
        >
          <Text className="text-xs font-bold text-white">{actionLabel}</Text>
        </Pressable>
      )}
      {error ? <Text accessibilityRole="alert" className="mt-2 text-xs text-[#a83224]">{error}</Text> : null}
      <Text className="mt-2 text-xs text-[#514941]">
        Ruta de <AttributionLink url="https://project-osrm.org/">OSRM</AttributionLink> · Datos ©{' '}
        <AttributionLink url="https://www.openstreetmap.org/copyright">OpenStreetMap</AttributionLink> ·{' '}
        <AttributionLink url="https://www.openstreetmap.org/fixthemap">Reportar un error del mapa</AttributionLink>
      </Text>
    </View>
  );
}
