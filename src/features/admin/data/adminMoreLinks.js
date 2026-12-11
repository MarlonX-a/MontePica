export const billingReadPermissions = [
  'accounts.read',
  'settlements.read',
  'cancellations.read',
  'refunds.read',
];

const rewardsPermissions = [
  'points.read',
  'points.configure',
  'rewards.read',
  'rewards.manage',
  'redemptions.read',
  'redemptions.manage',
];

const hasAny = (granted, required) => required.some((permission) => granted.includes(permission));

export function getAdminMoreLinks(permissions = []) {
  return [
    { key: 'operations', label: 'Jornada y caja', href: '/admin/operations', visible: permissions.includes('operations.read') },
    { key: 'products', label: 'Productos', href: '/admin/products', visible: true },
    { key: 'users', label: 'Usuarios', href: '/admin/users', visible: true },
    { key: 'billing', label: 'Cobros', href: '/admin/billing', visible: hasAny(permissions, billingReadPermissions) },
    { key: 'deliveries', label: 'Domicilios', href: '/admin/deliveries', visible: true },
    { key: 'rewards', label: 'Puntos', href: '/admin/rewards', visible: hasAny(permissions, rewardsPermissions) },
  ]
    .filter(({ visible }) => visible)
    .map(({ key, label, href }) => ({ key, label, href }));
}
