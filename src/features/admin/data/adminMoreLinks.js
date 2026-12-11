export const billingReadPermissions = [
  "accounts.read",
  "settlements.read",
  "cancellations.read",
  "refunds.read",
];

const rewardsPermissions = [
  "points.read",
  "points.configure",
  "rewards.read",
  "rewards.manage",
  "redemptions.read",
  "redemptions.manage",
];

const SECTIONS = [
  {
    title: "Operación",
    items: [
      {
        key: "operations",
        label: "Jornada y caja",
        href: "/admin/operations",
        anyOf: ["operations.read"],
      },
      {
        key: "billing",
        label: "Cobros",
        href: "/admin/billing",
        anyOf: billingReadPermissions,
      },
      {
        key: "deliveries",
        label: "Domicilios y cobertura",
        href: "/admin/deliveries",
        anyOf: ["delivery.read"],
      },
      {
        key: "inventory",
        label: "Inventario",
        href: "/admin/inventory",
        anyOf: ["inventory.read"],
      },
    ],
  },
  {
    title: "Catálogo",
    items: [
      {
        key: "products",
        label: "Productos y categorías",
        href: "/admin/products",
        anyOf: ["catalog.read"],
      },
    ],
  },
  {
    title: "Personas",
    items: [
      {
        key: "clients",
        label: "Clientes",
        href: "/admin/clients",
        anyOf: ["users.read"],
      },
      {
        key: "users",
        label: "Usuarios y roles",
        href: "/admin/users",
        anyOf: ["users.read"],
      },
    ],
  },
  {
    title: "Fidelidad",
    items: [
      {
        key: "rewards",
        label: "Puntos y recompensas",
        href: "/admin/rewards",
        anyOf: rewardsPermissions,
      },
    ],
  },
];

// `badges` maps a link key to a live count (cuentas por cobrar, domicilios por aprobar…).
export function getAdminMoreSections(permissions = [], badges = {}) {
  const granted = permissions ?? [];
  return SECTIONS.map(({ title, items }) => ({
    title,
    items: items
      .filter(({ anyOf }) =>
        anyOf.some((permission) => granted.includes(permission)),
      )
      .map(({ key, label, href }) => ({
        key,
        label,
        href,
        ...(badges[key] > 0 ? { badge: badges[key] } : {}),
      })),
  })).filter(({ items }) => items.length);
}
