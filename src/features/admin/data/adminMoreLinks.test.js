import assert from "node:assert/strict";
import { test } from "node:test";
import {
  billingReadPermissions,
  getAdminMoreSections,
} from "./adminMoreLinks.js";

const shape = (sections) =>
  sections.map(({ title, items }) => [title, items.map(({ key }) => key)]);
const everything = [
  "operations.read",
  "accounts.read",
  "delivery.read",
  "inventory.read",
  "catalog.read",
  "users.read",
  "points.read",
];

test("groups every link under Operación, Catálogo, Personas and Fidelidad", () => {
  assert.deepEqual(shape(getAdminMoreSections(everything)), [
    ["Operación", ["operations", "billing", "deliveries", "inventory"]],
    ["Catálogo", ["products"]],
    ["Personas", ["clients", "users"]],
    ["Fidelidad", ["rewards"]],
  ]);
});

test("each link points to its existing route", () => {
  const hrefs = Object.fromEntries(
    getAdminMoreSections(everything)
      .flatMap(({ items }) => items)
      .map(({ key, href }) => [key, href]),
  );
  assert.deepEqual(hrefs, {
    operations: "/admin/operations",
    billing: "/admin/billing",
    deliveries: "/admin/deliveries",
    inventory: "/admin/inventory",
    products: "/admin/products",
    clients: "/admin/clients",
    users: "/admin/users",
    rewards: "/admin/rewards",
  });
});

test("hides links the account cannot read and drops empty sections", () => {
  assert.deepEqual(shape(getAdminMoreSections(["catalog.read"])), [
    ["Catálogo", ["products"]],
  ]);
  assert.deepEqual(getAdminMoreSections(undefined), []);
});

test("billing appears for each billing read permission", () => {
  for (const permission of billingReadPermissions) {
    assert.deepEqual(
      shape(getAdminMoreSections([permission])),
      [["Operación", ["billing"]]],
      permission,
    );
  }
});

test("clients need users.read; points appear for any rewards permission", () => {
  assert.deepEqual(shape(getAdminMoreSections(["users.read"])), [
    ["Personas", ["clients", "users"]],
  ]);
  assert.deepEqual(shape(getAdminMoreSections(["redemptions.manage"])), [
    ["Fidelidad", ["rewards"]],
  ]);
});

test("shows a live count badge only when the count is above zero", () => {
  const items = getAdminMoreSections(everything, {
    billing: 2,
    deliveries: 0,
  }).flatMap((section) => section.items);
  assert.equal(items.find(({ key }) => key === "billing").badge, 2);
  assert.equal(items.find(({ key }) => key === "deliveries").badge, undefined);
  assert.equal(items.find(({ key }) => key === "users").badge, undefined);
});
