// The delivery address the client picked, shared by the cart and the address screen.
// It lives in memory only; without a pick the cart uses the newest usable address.
const selected = new Map();
const listeners = new Set();
let version = 0;

export function getSelectedAddressId(clientId) {
  return selected.get(clientId) ?? null;
}

export function selectAddress(clientId, addressId) {
  selected.set(clientId, addressId);
  version += 1;
  for (const listener of listeners) listener();
}

export function subscribeToAddressSelection(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getAddressSelectionVersion() {
  return version;
}
