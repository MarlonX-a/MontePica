import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapAdminProduct } from './adminCatalogMapper.js';

test('keeps the price in cents next to the dollar value used by the edit form', () => {
  const product = mapAdminProduct({ id: 'p1', name: 'Ceviche', priceCents: 650 });
  assert.equal(product.priceCents, 650);
  assert.equal(product.price, 6.5);
});
