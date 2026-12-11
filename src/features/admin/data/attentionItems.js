import { countLabel } from '../../../shared/text/countLabel.js';

// Most urgent first: the kitchen and the tables can't wait, money can wait a few minutes.
const ITEMS = [
  {
    key: 'pendingOrders',
    singular: 'pedido por confirmar',
    plural: 'pedidos por confirmar',
    href: { pathname: '/admin/orders', params: { status: 'submitted' } },
  },
  {
    key: 'attentionTables',
    singular: 'mesa requiere atención',
    plural: 'mesas requieren atención',
    href: { pathname: '/admin/tables', params: { filter: 'attention' } },
  },
  {
    key: 'pendingDeliveries',
    singular: 'domicilio por aprobar',
    plural: 'domicilios por aprobar',
    href: { pathname: '/admin/orders', params: { modality: 'delivery' } },
  },
  {
    key: 'pendingTransfers',
    singular: 'transferencia por verificar',
    plural: 'transferencias por verificar',
    href: { pathname: '/admin/deliveries', params: { section: 'transfers' } },
  },
  {
    key: 'pendingCancellations',
    singular: 'cancelación por decidir',
    plural: 'cancelaciones por decidir',
    href: { pathname: '/admin/billing', params: { tab: 'cancellations' } },
  },
  {
    key: 'dueAccounts',
    singular: 'cuenta por cobrar',
    plural: 'cuentas por cobrar',
    href: { pathname: '/admin/billing', params: { tab: 'due' } },
  },
];

export function buildAttentionItems(counts = {}) {
  return ITEMS.filter(({ key }) => counts[key] > 0).map(
    ({ key, singular, plural, href }) => ({
      key,
      label: countLabel(counts[key], singular, plural),
      href,
    }),
  );
}
