const MINUTE_MS = 60 * 1000;
const MINUTES_PER_HOUR = 60;

// Kitchen tickets care about how long an order has waited, not its full date.
export function elapsedLabel(value, now = new Date()) {
  if (!value) return "";
  const since = new Date(value).getTime();
  if (Number.isNaN(since)) return "";
  const minutes = Math.floor((now.getTime() - since) / MINUTE_MS);
  if (minutes < 1) return "recién";
  if (minutes < MINUTES_PER_HOUR) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  return rest ? `hace ${hours} h ${rest} min` : `hace ${hours} h`;
}
