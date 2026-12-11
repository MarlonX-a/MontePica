export function mapAdminCategory(category) {
  return {
    id: category.id,
    name: category.name,
    active: category.active,
    sortOrder: category.sortOrder,
  };
}

export function mapAdminProduct(product) {
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    description: product.description || '',
    price: product.priceCents / 100,
    priceCents: product.priceCents,
    categoryId: product.categoryId,
    category: product.categoryName,
    visible: product.visibleInMenu,
    active: product.active,
    tracksInventory: product.tracksInventory,
    imageUrl: product.imageUrl,
    sortOrder: product.sortOrder,
  };
}

export function getAdminProductPayload(values, categories, currentProduct) {
  const category = categories.find((item) => item.id === values.categoryId);
  const payload = {
    name: values.name,
    description: values.description || null,
    categoryId: category.id,
    priceCents: Math.round(Number(values.price) * 100),
    visibleInMenu: values.visibleInMenu === true,
    active: values.status === 'Activo',
  };

  if (!currentProduct) {
    return {
      ...payload,
      sku: values.sku,
      active: values.status === 'Activo',
      tracksInventory: true,
      sortOrder: 0,
    };
  }

  return payload;
}

// Products hidden from the client menu (water, ice, bread) can still be added by waiters.
export function getProductStatus(product) {
  if (!product.active) return { label: 'Inactivo', tone: 'neutral' };
  if (!product.visible) return { label: 'Solo mesero', tone: 'warning' };
  return { label: 'En el menú', tone: 'success' };
}
