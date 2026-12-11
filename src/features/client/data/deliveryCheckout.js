// Requests arrive newest first, so the first match is the latest address the client gave.
export function getDeliveryCheckout(requests) {
  const approvedRequest = requests.find(
    (item) => item.status === 'approved' && item.usableToday,
  );
  const pendingRequest = requests.find((item) => item.status === 'pending');
  return {
    approvedRequest,
    pendingRequest,
    shouldAskForAddress: !approvedRequest && !pendingRequest,
  };
}
