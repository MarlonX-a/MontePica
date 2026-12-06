export function formatMoney(cents, currency = 'USD') {
  if (!Number.isFinite(cents)) return '—';
  return new Intl.NumberFormat('es-EC', { style: 'currency', currency }).format(cents / 100);
}
