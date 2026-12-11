import { test } from "node:test";
import assert from "node:assert/strict";
import { hiddenMenuProducts, searchProducts } from "./productPicker.js";

const products = [
  {
    id: "p1",
    name: "Ceviche de camarón",
    priceCents: 900,
    active: true,
    visibleInMenu: true,
  },
  {
    id: "p2",
    name: "Agua sin gas",
    priceCents: 100,
    active: true,
    visibleInMenu: false,
  },
  {
    id: "p3",
    name: "Hielo",
    priceCents: 0,
    active: true,
    visibleInMenu: false,
  },
  {
    id: "p4",
    name: "Pan",
    priceCents: 50,
    active: false,
    visibleInMenu: false,
  },
  {
    id: "p5",
    name: "Limonada",
    priceCents: 200,
    active: true,
    visibleInMenu: true,
  },
];

test("an empty search lists every active product, hidden ones included, by name", () => {
  assert.deepEqual(
    searchProducts(products, "  ").map((product) => product.id),
    ["p2", "p1", "p3", "p5"],
  );
});

test("search ignores accents and letter case", () => {
  assert.deepEqual(
    searchProducts(products, "CAMARON").map((product) => product.id),
    ["p1"],
  );
});

test("search matches any part of the name", () => {
  assert.deepEqual(
    searchProducts(products, "gas").map((product) => product.id),
    ["p2"],
  );
});

test("inactive products never appear, even when searched", () => {
  assert.deepEqual(searchProducts(products, "pan"), []);
});

test("quick chips are the active products hidden from the client menu", () => {
  assert.deepEqual(
    hiddenMenuProducts(products).map((product) => product.name),
    ["Agua sin gas", "Hielo"],
  );
});
