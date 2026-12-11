import assert from "node:assert/strict";
import { test } from "node:test";
import { billingReadPermissions, getAdminMoreLinks } from "./adminMoreLinks.js";

const keys = (permissions) =>
  getAdminMoreLinks(permissions).map((link) => link.key);

test("always offers products, users and deliveries, in order", () => {
  assert.deepEqual(getAdminMoreLinks([]), [
    { key: "products", label: "Productos", href: "/admin/products" },
    { key: "users", label: "Usuarios", href: "/admin/users" },
    { key: "deliveries", label: "Domicilios", href: "/admin/deliveries" },
  ]);
});

test("day and cash management comes first for accounts that can read operations", () => {
  assert.deepEqual(getAdminMoreLinks(["operations.read"])[0], {
    key: "operations",
    label: "Jornada y caja",
    href: "/admin/operations",
  });
  assert.deepEqual(keys(["operations.open"]), [
    "products",
    "users",
    "deliveries",
  ]);
});

test("billing appears for each billing read permission and only for them", () => {
  for (const permission of billingReadPermissions) {
    assert.deepEqual(
      keys([permission]),
      ["products", "users", "billing", "deliveries"],
      permission,
    );
  }
  assert.deepEqual(keys(["inventory.read"]), [
    "products",
    "users",
    "deliveries",
  ]);
});

test("billing read permissions list the four resources", () => {
  assert.deepEqual([...billingReadPermissions].sort(), [
    "accounts.read",
    "cancellations.read",
    "refunds.read",
    "settlements.read",
  ]);
});

test("points appears for each rewards permission and only for them", () => {
  const rewards = [
    "points.read",
    "points.configure",
    "rewards.read",
    "rewards.manage",
    "redemptions.read",
    "redemptions.manage",
  ];
  for (const permission of rewards) {
    assert.deepEqual(
      keys([permission]),
      ["products", "users", "deliveries", "rewards"],
      permission,
    );
  }
  assert.deepEqual(keys(["points.write", "refunds.execute"]), [
    "products",
    "users",
    "deliveries",
  ]);
});

test("shows every link when all permissions are granted", () => {
  assert.deepEqual(keys(["operations.read", "accounts.read", "points.read"]), [
    "operations",
    "products",
    "users",
    "billing",
    "deliveries",
    "rewards",
  ]);
  assert.equal(
    getAdminMoreLinks(["points.read"]).at(-1).href,
    "/admin/rewards",
  );
});

test("tolerates missing permissions", () => {
  assert.deepEqual(keys(undefined), ["products", "users", "deliveries"]);
});
