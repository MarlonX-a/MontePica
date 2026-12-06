const ROUTE_URL = 'https://routing.openstreetmap.de/routed-car/route/v1/driving';
const MIN_REQUEST_INTERVAL_MS = 1000;
let nextRequestAt = 0;

function isCoordinate({ latitude, longitude } = {}) {
  return Number.isFinite(latitude) && Math.abs(latitude) <= 90
    && Number.isFinite(longitude) && Math.abs(longitude) <= 180;
}

export function getRestaurantLocation() {
  const latitude = process.env.EXPO_PUBLIC_RESTAURANT_LATITUDE?.trim();
  const longitude = process.env.EXPO_PUBLIC_RESTAURANT_LONGITUDE?.trim();
  if (!latitude || !longitude) return null;
  const point = { latitude: Number(latitude), longitude: Number(longitude) };
  return isCoordinate(point) ? point : null;
}

function readRoute(payload) {
  if (payload?.code === 'NoRoute' || payload?.code === 'NoSegment') {
    throw new Error('No se encontró un trayecto por carretera entre estos puntos.');
  }

  const route = payload?.routes?.[0];
  const points = route?.geometry?.coordinates;
  if (payload?.code !== 'Ok' || route?.geometry?.type !== 'LineString'
    || !Number.isFinite(route.distance) || route.distance < 0
    || !Number.isFinite(route.duration) || route.duration < 0
    || !Array.isArray(points) || points.length < 2) {
    throw new Error('El servicio de rutas devolvió una respuesta inválida.');
  }

  const coordinates = points.map((point) => {
    const [longitude, latitude] = Array.isArray(point) ? point : [];
    const coordinate = { latitude, longitude };
    if (!isCoordinate(coordinate)) throw new Error('El servicio devolvió un trayecto inválido.');
    return coordinate;
  });

  return { distanceKm: route.distance / 1000, durationMinutes: route.duration / 60, coordinates };
}

export async function fetchDeliveryRoute(origin, destination, { signal, isNative = false } = {}) {
  if (!origin || !destination || !isCoordinate(origin) || !isCoordinate(destination)) {
    throw new Error('Faltan coordenadas válidas para calcular el trayecto.');
  }

  const now = Date.now();
  if (now < nextRequestAt) throw new Error('Espera un momento antes de volver a consultar.');
  nextRequestAt = now + MIN_REQUEST_INTERVAL_MS;

  const points = [origin, destination].map(({ longitude, latitude }) => `${longitude},${latitude}`).join(';');
  const url = `${ROUTE_URL}/${points}?overview=full&geometries=geojson&steps=false&generate_hints=false`;
  let response;
  try {
    response = await fetch(url, {
      signal,
      credentials: 'omit',
      headers: isNative ? { 'User-Agent': 'MontePica-Class/1.0' } : undefined,
    });
  } catch {
    throw new Error('No se pudo conectar con el servicio de rutas.');
  }

  if (!response.ok && response.status !== 400) {
    throw new Error('El servicio de rutas no está disponible. Inténtalo más tarde.');
  }

  const payload = await response.json().catch(() => null);
  return readRoute(payload);
}
