import apiClient from "@/shared/api/apiClient";

const PAGE_LIMIT = 100;

export async function getFloor(signal) {
  const { data } = await apiClient.get("/admin/floor", { signal });
  return data;
}

export async function getFloorTable(tableId, signal) {
  const { data } = await apiClient.get(`/admin/floor/tables/${tableId}`, {
    signal,
  });
  return data;
}

// Transfers waiting for verification; the table detail keeps the ones of its accounts.
export async function getPendingTransfers(signal) {
  const { data } = await apiClient.get("/admin/payments", {
    params: {
      status: "pendingVerification",
      method: "transfer",
      limit: PAGE_LIMIT,
    },
    signal,
  });
  return data.items || [];
}

// Client cancellation requests for orders already in preparation.
export async function getPendingCancellations(signal) {
  const { data } = await apiClient.get("/admin/cancellation-requests", {
    params: { status: "pending", modality: "local", limit: PAGE_LIMIT },
    signal,
  });
  return data.items || [];
}

export async function getLocalOrders(status, signal) {
  const { data } = await apiClient.get("/admin/orders", {
    params: { modality: "local", status, page: 1, limit: PAGE_LIMIT },
    signal,
  });
  return data.items || [];
}

export async function getStaffOrder(id, signal) {
  const { data } = await apiClient.get(`/admin/orders/${id}`, { signal });
  return data;
}

export async function getStaffAccount(id, signal) {
  const { data } = await apiClient.get(`/admin/accounts/${id}`, { signal });
  return data;
}

// Admin catalog: unlike the client menu it includes products hidden from the menu.
export async function getStaffProducts(signal) {
  const products = [];
  for (let page = 1; ; page += 1) {
    const { data } = await apiClient.get("/admin/products", {
      params: { page, limit: PAGE_LIMIT },
      signal,
    });
    const items = data.items || [];
    products.push(...items);
    if (page * PAGE_LIMIT >= (data.total || 0) || !items.length)
      return products;
  }
}
