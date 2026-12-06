export function countLabel(count, singular, plural) {
  const total = Number.isFinite(count) ? count : 0;
  return `${total} ${total === 1 ? singular : plural}`;
}
