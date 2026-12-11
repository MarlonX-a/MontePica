const MAX_ALIAS_LENGTH = 80;
const ACTIVE_STATUSES = new Set(['pending', 'approved']);
const VIEW_BY_STATUS = {
  pending: 'waiting',
  approved: 'approved',
  rejected: 'rejected',
  cancelled: 'ended',
  finished: 'ended',
};
const TABLE_STATUS_LABELS = { free: 'Libre', occupied: 'Ocupada' };
const codeCollator = new Intl.Collator('es', {
  numeric: true,
  sensitivity: 'base',
});

// GET /me/participants lists the newest request first.
export function pickActiveParticipation(items) {
  return (items ?? []).find((item) => ACTIVE_STATUSES.has(item.status)) ?? null;
}

export function participationView(participant) {
  if (!participant) return 'loading';
  return VIEW_BY_STATUS[participant.status] ?? 'ended';
}

export function tableLabel(tableCode) {
  const code = typeof tableCode === 'string' ? tableCode.trim() : '';
  if (!code) return 'Tu mesa';
  return /^mesa\b/i.test(code) ? code : `Mesa ${code}`;
}

export function validateAlias(value) {
  const alias = typeof value === 'string' ? value.trim() : '';
  if (!alias) return { alias, error: 'Escribe tu nombre.' };
  if (alias.length > MAX_ALIAS_LENGTH)
    return { alias, error: 'Usa un nombre de hasta 80 caracteres.' };
  return { alias, error: '' };
}

export function tableOptions(items) {
  return [...(items ?? [])]
    .sort((a, b) => codeCollator.compare(a.tableCode, b.tableCode))
    .map((table) => {
      const statusLabel =
        TABLE_STATUS_LABELS[table.status] ?? TABLE_STATUS_LABELS.free;
      return {
        ...table,
        statusLabel,
        accessibilityLabel: `${tableLabel(table.tableCode)}, ${statusLabel.toLocaleLowerCase('es')}`,
      };
    });
}

export function dineInMenuParams(participant) {
  return {
    service: 'dine-in',
    table: tableLabel(participant?.tableCode),
    visitId: participant?.visitId,
  };
}

// For sentences such as "El mesero confirmará que estás en la mesa M05".
export function tablePhrase(tableCode) {
  const label = tableLabel(tableCode);
  return label === 'Tu mesa'
    ? 'tu mesa'
    : `la ${label.replace(/^mesa/i, 'mesa')}`;
}
