import { formatMoney } from '../../../shared/format/formatMoney.js';

export function mapApiMenuProduct(apiProduct) {
  const category = apiProduct.category?.name ?? 'Otros';
  const priceCents = Number(apiProduct.priceCents);

  return {
    id: apiProduct.id,
    sku: apiProduct.sku,
    name: apiProduct.name,
    description: apiProduct.description ?? '',
    price: formatMoney(priceCents),
    priceCents,
    category,
    image: apiProduct.imageUrl ? { uri: apiProduct.imageUrl } : null,
    tracksInventory: Boolean(apiProduct.tracksInventory),
  };
}
