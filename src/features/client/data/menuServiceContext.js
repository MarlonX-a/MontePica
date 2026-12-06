const DELIVERY_LABEL = 'Pedido a domicilio';
const SALON_LABEL = 'Servicio en salón';

function firstParam(value) {
  return Array.isArray(value) ? value[0] : value;
}

// The Menú tab opens /menu without params; a scanned table passes dine-in + visitId.
// Anything that is not dine-in is a delivery order, so cart items always carry a valid service.
export function getMenuServiceContext(params = {}) {
  if (firstParam(params.service) !== 'dine-in') {
    return { service: 'delivery', table: undefined, visitId: undefined, isDineIn: false, label: DELIVERY_LABEL };
  }

  const table = firstParam(params.table);
  return {
    service: 'dine-in',
    table,
    visitId: firstParam(params.visitId),
    isDineIn: true,
    label: table ? `${table} · ${SALON_LABEL}` : SALON_LABEL,
  };
}
