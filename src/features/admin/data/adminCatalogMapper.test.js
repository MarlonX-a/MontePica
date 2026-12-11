import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getAdminProductPayload,
  getProductStatus,
  mapAdminProduct,
} from './adminCatalogMapper.js';

test('keeps the price in cents next to the dollar value used by the edit form', () => {
  const product = mapAdminProduct({
    id: 'p1',
    name: 'Ceviche',
    priceCents: 650,
  });
  assert.equal(product.priceCents, 650);
  assert.equal(product.price, 6.5);
});

const categories = [{ id: 'c1', name: 'Bebidas', active: true }];
const formValues = {
  sku: 'AGUA',
  name: 'Agua',
  description: '',
  categoryId: 'c1',
  price: '1',
  status: 'Activo',
};

test('a new product is visible in the client menu unless the toggle is turned off', () => {
  assert.equal(
    getAdminProductPayload({ ...formValues, visibleInMenu: true }, categories)
      .visibleInMenu,
    true,
  );
  assert.equal(
    getAdminProductPayload({ ...formValues, visibleInMenu: false }, categories)
      .visibleInMenu,
    false,
  );
});

test('editing keeps the visibility chosen in the toggle', () => {
  const payload = getAdminProductPayload(
    { ...formValues, visibleInMenu: false },
    categories,
    { id: 'p1' },
  );
  assert.equal(payload.visibleInMenu, false);
});

test('a product hidden from the menu is tagged as waiter only', () => {
  assert.deepEqual(getProductStatus({ active: true, visible: false }), {
    label: 'Solo mesero',
    tone: 'warning',
  });
  assert.deepEqual(getProductStatus({ active: true, visible: true }), {
    label: 'En el menú',
    tone: 'success',
  });
  assert.deepEqual(getProductStatus({ active: false, visible: false }), {
    label: 'Inactivo',
    tone: 'neutral',
  });
});
