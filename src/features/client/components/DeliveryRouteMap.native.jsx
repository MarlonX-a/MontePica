import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import palette from '@/shared/theme/palette.json';

const edgePadding = { top: 36, right: 36, bottom: 44, left: 36 };
const initialDelta = { latitudeDelta: 0.015, longitudeDelta: 0.015 };

export default function DeliveryRouteMap({ origin, destination, coordinates }) {
  const map = useRef(null);
  const [ready, setReady] = useState(false);
  const [hasLayout, setHasLayout] = useState(false);

  useEffect(() => {
    if (!ready || !hasLayout) return;
    map.current?.fitToCoordinates([origin, ...coordinates, destination], { edgePadding, animated: false });
  }, [coordinates, destination, hasLayout, origin, ready]);

  return (
    <View style={styles.container}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        initialRegion={{ ...origin, ...initialDelta }}
        onMapReady={() => setReady(true)}
        onLayout={({ nativeEvent: { layout } }) => setHasLayout(layout.width > 0 && layout.height > 0)}
        accessibilityLabel="Trayecto de la cevichería al punto adjunto"
        toolbarEnabled={false}
      >
        <Polyline coordinates={coordinates} strokeColor={palette.green} strokeWidth={4} />
        <Marker coordinate={origin} title="MontePica" pinColor={palette.green} />
        <Marker coordinate={destination} title="Ubicación adjunta" pinColor={palette.red} />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { height: 240, borderRadius: 12, overflow: 'hidden', backgroundColor: palette.cream },
});
