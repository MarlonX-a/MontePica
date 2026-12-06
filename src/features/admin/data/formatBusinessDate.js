const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const BUSINESS_DATE = /^(\d{4})-(\d{2})-(\d{2})(?:T[\d:.]+(?:Z|[+-]\d{2}:\d{2})?)?$/;

// Operating days arrive as plain YYYY-MM-DD or, from some endpoints, as the local midnight
// in UTC (2026-12-06T05:00:00.000Z). Parsing either with Date would shift the day west of
// Greenwich, so the calendar parts are read directly.
export function formatBusinessDate(value, fallback = '') {
  const match = typeof value === 'string' ? BUSINESS_DATE.exec(value) : null;
  const month = match ? MONTHS[Number(match[2]) - 1] : undefined;
  if (!match || !month) return fallback;
  return `${Number(match[3])} ${month} ${match[1]}`;
}
