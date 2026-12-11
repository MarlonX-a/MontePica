const DEV_API_PORT = 3000;
const API_PATH = '/api/v1';

function hostnameOf(serverHost) {
  const match = /^(\[[^\]]+\]|[^:/]+)/.exec(serverHost.trim());
  // The API listens on IPv4 only; 'localhost' may resolve to ::1, where another dev server can answer.
  return match?.[1] === 'localhost' ? '127.0.0.1' : match?.[1];
}

// In development the API runs on the same machine as Metro, so its address follows
// whatever network that machine is on; compiled builds have no Metro and use the configured URL.
export function resolveApiBaseUrl({
  isDevelopment,
  devServerHost,
  configuredUrl,
}) {
  const hostname =
    isDevelopment && devServerHost ? hostnameOf(devServerHost) : undefined;
  if (hostname) return `http://${hostname}:${DEV_API_PORT}${API_PATH}`;
  return configuredUrl || undefined;
}
