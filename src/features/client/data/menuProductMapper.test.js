import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mapApiMenuProduct } from './menuProductMapper.js';

const apiProduct = {
  id: 'p1',
  sku: 'CEV-001',
  name: 'Ceviche de camarón',
  description: 'Con limón',
  priceCents: 650,
  category: { name: 'Ceviches' },
  imageUrl: 'https://cdn.example.com/c.jpg',
  tracksInventory: 1,
};

test('mapApiMenuProduct maps real API fields only', () => {
  assert.deepEqual(mapApiMenuProduct(apiProduct), {
    id: 'p1',
    sku: 'CEV-001',
    name: 'Ceviche de camarón',
    description: 'Con limón',
    price: '$6,50',
    priceCents: 650,
    category: 'Ceviches',
    image: { uri: 'https://cdn.example.com/c.jpg' },
    tracksInventory: true,
  });
});

test('mapApiMenuProduct falls back for missing category, description and image', () => {
  const product = mapApiMenuProduct({ ...apiProduct, category: null, description: null, imageUrl: null, tracksInventory: undefined });
  assert.equal(product.category, 'Otros');
  assert.equal(product.description, '');
  assert.equal(product.image, null);
  assert.equal(product.tracksInventory, false);
});

test('mapApiMenuProduct does not invent icon, detail or availability', () => {
  const product = mapApiMenuProduct(apiProduct);
  assert.equal('icon' in product, false);
  assert.equal('detail' in product, false);
  assert.equal('availability' in product, false);
});
