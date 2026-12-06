import { formatMoney } from '../../../shared/format/formatMoney.js';
import { orderEventLabel } from '../../../shared/orders/orderEventLabel.js';

const statusLabels = {
  submitted: 'Recibido',
  preparing: 'En preparación',
  ready: 'Listo',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

const UNKNOWN_TABLE_LABEL = 'Mesa sin código';
const UNKNOWN_PRODUCT_LABEL = 'Producto sin nombre';

export function mapWaiterOrder(order, productNames, tableCodes) {
  const tableCode = order.visitId ? tableCodes.get(order.visitId) : null;
  return {
    ...order,
    displayId: order.id.slice(0, 8).toUpperCase(),
    statusLabel: statusLabels[order.status] || order.status,
    tableLabel: tableCode || UNKNOWN_TABLE_LABEL,
    tableUnavailable: !tableCode,
    submittedLabel: formatDate(order.submittedAt),
    totalLabel: formatMoney(order.totalCents, order.currency),
    items: (order.items || []).map((item) => ({
      ...item,
      name: productNames.get(item.productId) || UNKNOWN_PRODUCT_LABEL,
      unitPriceLabel: formatMoney(item.unitPriceCents, order.currency),
      subtotalLabel: formatMoney(item.subtotalCents, order.currency),
      notes: item.notes || '',
    })),
    history: (order.history || []).map((event) => ({
      ...event,
      label: orderEventLabel(event.event),
      occurredLabel: formatDate(event.occurredAt),
    })),
  };
}

function formatDate(value) {
  if (!value) return 'Fecha no disponible';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible';
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
