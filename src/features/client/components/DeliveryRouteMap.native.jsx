import { useState } from 'react';
import { Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

function buildMapHtml(origin, destination, coordinates) {
  const points = coordinates.map(({ longitude, latitude }) => [longitude, latitude]);
  const start = [origin.longitude, origin.latitude];
  const end = [destination.longitude, destination.latitude];
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'unsafe-inline' https://cdn.jsdelivr.net; connect-src https://tiles.openfreemap.org; img-src data: blob: https://tiles.openfreemap.org; worker-src blob:; font-src https://tiles.openfreemap.org" />
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/maplibre-gl@5.6.2/dist/maplibre-gl.css" />
    <style>html,body,#map{height:100%;margin:0}</style></head><body><div id="map"></div>
    <script src="https://cdn.jsdelivr.net/npm/maplibre-gl@5.6.2/dist/maplibre-gl.js"></script>
    <script>
      try {
        const points = ${JSON.stringify(points)};
        const start = ${JSON.stringify(start)};
        const end = ${JSON.stringify(end)};
        const map = new maplibregl.Map({container:'map', style:'https://tiles.openfreemap.org/styles/liberty', center:start, zoom:12});
        map.on('load', () => {
          map.addSource('route', {type:'geojson', data:{type:'Feature', properties:{}, geometry:{type:'LineString', coordinates:points}}});
          map.addLayer({id:'route', type:'line', source:'route', paint:{'line-color':'#24543a','line-width':4}});
          new maplibregl.Marker({color:'#24543a'}).setLngLat(start).addTo(map);
          new maplibregl.Marker({color:'#c72f32'}).setLngLat(end).addTo(map);
          const bounds = new maplibregl.LngLatBounds();
          [start, ...points, end].forEach(point => bounds.extend(point));
          map.fitBounds(bounds, {padding:36, duration:0, maxZoom:16});
        });
        map.on('error', () => window.ReactNativeWebView.postMessage('error'));
      } catch (error) { window.ReactNativeWebView.postMessage('error'); }
    </script></body></html>`;
}

export default function DeliveryRouteMap({ origin, destination, coordinates }) {
  const [failed, setFailed] = useState(false);

  if (failed) return <Text className="text-xs text-mp-muted">No se pudo cargar el mapa. La distancia y el tiempo siguen disponibles.</Text>;

  return <View style={{ height: 240, borderRadius: 12, overflow: 'hidden' }}>
    <WebView
      accessibilityLabel="Trayecto de la cevichería al punto adjunto"
      originWhitelist={['about:blank']}
      source={{ html: buildMapHtml(origin, destination, coordinates) }}
      onMessage={(event) => { if (event.nativeEvent.data === 'error') setFailed(true); }}
      onError={() => setFailed(true)}
      onShouldStartLoadWithRequest={(request) => request.url === 'about:blank'}
      allowFileAccess={false}
      allowFileAccessFromFileURLs={false}
      allowUniversalAccessFromFileURLs={false}
    />
  </View>;
}
