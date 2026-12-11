import apiClient from "@/shared/api/apiClient";

// Each count asks one page of one item and reads `total`. A count the account cannot read,
// or that fails, is null so the screen simply leaves it out.
async function countOf(path, params, signal) {
  try {
    const { data } = await apiClient.get(path, {
      params: { ...params, page: 1, limit: 1 },
      signal,
    });
    return Number.isFinite(data?.total) ? data.total : null;
  } catch {
    return null;
  }
}

export async function getAttentionCounts(
  permissions,
  { operatingDayId } = {},
  signal,
) {
  const can = (permission) => permissions.includes(permission);
  const skip = Promise.resolve(null);
  const [
    pendingOrders,
    pendingDeliveries,
    pendingTransfers,
    pendingCancellations,
    dueAccounts,
  ] = await Promise.all([
    can("orders.read") && operatingDayId
      ? countOf(
          "/admin/orders",
          { operatingDayId, status: "submitted" },
          signal,
        )
      : skip,
    can("delivery.read")
      ? countOf("/admin/delivery-requests", { status: "pending" }, signal)
      : skip,
    can("payments.read")
      ? countOf(
          "/admin/payments",
          { method: "transfer", status: "pendingVerification" },
          signal,
        )
      : skip,
    can("cancellations.read")
      ? countOf("/admin/cancellation-requests", { status: "pending" }, signal)
      : skip,
    can("accounts.read")
      ? countOf("/admin/accounts", { status: "open" }, signal)
      : skip,
  ]);
  return {
    pendingOrders,
    pendingDeliveries,
    pendingTransfers,
    pendingCancellations,
    dueAccounts,
  };
}
