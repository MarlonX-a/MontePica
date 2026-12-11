const MIN_QUANTITY = 1;
const MAX_QUANTITY = 999;
const MAX_LINES = 100;
const MAX_NOTES_LENGTH = 500;
const UNKNOWN_PRODUCT_LABEL = 'Producto sin nombre';

export function editorLinesFromOrder(order, productNames) {
  return (order.items || []).map((item) => ({
    productId: item.productId,
    name:
      productNames.get(item.productId) ||
      item.productName ||
      UNKNOWN_PRODUCT_LABEL,
    quantity: item.quantity,
    unitPriceCents: item.unitPriceCents,
    notes: item.notes || '',
  }));
}

export function addProductLine(lines, product) {
  if (lines.some((line) => line.productId === product.id)) {
    return changeLineQuantity(lines, product.id, 1);
  }
  return [
    ...lines,
    {
      productId: product.id,
      name: product.name,
      quantity: 1,
      unitPriceCents: product.priceCents,
      notes: '',
    },
  ];
}

export function changeLineQuantity(lines, productId, delta) {
  return lines.map((line) => {
    if (line.productId !== productId) return line;
    const quantity = Math.min(
      MAX_QUANTITY,
      Math.max(MIN_QUANTITY, line.quantity + delta),
    );
    return { ...line, quantity };
  });
}

export function removeLine(lines, productId) {
  return lines.filter((line) => line.productId !== productId);
}

export function editorTotalCents(lines) {
  return lines.reduce(
    (total, line) => total + line.quantity * line.unitPriceCents,
    0,
  );
}

function validateOrderContent(lines, notes) {
  if (!lines.length) {
    return {
      error:
        'El pedido debe tener al menos un producto. Si no quieren nada, cancela el pedido.',
    };
  }
  if (lines.length > MAX_LINES) {
    return {
      error: `Un pedido puede tener como máximo ${MAX_LINES} productos distintos.`,
    };
  }
  const orderNotes = (notes || '').trim();
  if (orderNotes.length > MAX_NOTES_LENGTH) {
    return {
      error: `La nota del pedido puede tener como máximo ${MAX_NOTES_LENGTH} caracteres.`,
    };
  }
  const items = lines.map((line) => ({
    productId: line.productId,
    quantity: line.quantity,
    ...(line.notes ? { notes: line.notes } : {}),
  }));
  return { items, orderNotes };
}

// Same body as the client edit (PUT /me/orders/:id): items, optional notes and expectedVersion.
export function buildOrderEditPayload(lines, { notes, expectedVersion }) {
  const content = validateOrderContent(lines, notes);
  if (content.error) return { error: content.error };
  return {
    payload: {
      items: content.items,
      notes: content.orderNotes,
      expectedVersion,
    },
  };
}

// Body for POST /admin/visits/:visitId/orders: the client it is for, items and optional notes.
export function buildAddToTablePayload(lines, { participantId, notes }) {
  if (!participantId) return { error: 'Elige para quién es el pedido.' };
  const content = validateOrderContent(lines, notes);
  if (content.error) return { error: content.error };
  return {
    payload: {
      participantId,
      items: content.items,
      ...(content.orderNotes ? { notes: content.orderNotes } : {}),
    },
  };
}

// An order emptied in the editor is cancelled instead of saved, so nobody saves an empty order.
export function editPrimaryAction(order, lines, notes) {
  if (!lines.length) return 'cancel';
  return isOrderEdited(order, lines, notes) ? 'save' : 'none';
}

export function isOrderEdited(order, lines, notes) {
  const original = editorLinesFromOrder(order, new Map());
  if ((order.notes || '').trim() !== (notes || '').trim()) return true;
  if (original.length !== lines.length) return true;
  return original.some(
    (line, index) =>
      line.productId !== lines[index].productId ||
      line.quantity !== lines[index].quantity,
  );
}
