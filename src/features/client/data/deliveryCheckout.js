const isUsable = (item) => item.status === 'approved' && item.usableToday;

export function usableAddresses(requests) {
  return requests.filter(isUsable);
}

// Requests arrive newest first: without a valid pick, the newest usable address wins.
// stage: 'ready' (can send), 'review' (waiting for the restaurant) or 'missing' (needs an address).
export function getDeliveryCheckout(requests, selectedId) {
  const usable = usableAddresses(requests);
  const address =
    usable.find((item) => item.id === selectedId) ?? usable[0] ?? null;
  const pendingRequest =
    requests.find((item) => item.status === 'pending') ?? null;
  let stage = 'missing';
  if (address) stage = 'ready';
  else if (pendingRequest) stage = 'review';
  return { address, pendingRequest, stage };
}

export function deliveryTotals(productsCents, shippingFeeCents) {
  const shippingCents = Number.isFinite(shippingFeeCents)
    ? shippingFeeCents
    : 0;
  return {
    productsCents,
    shippingCents,
    totalCents: productsCents + shippingCents,
  };
}
