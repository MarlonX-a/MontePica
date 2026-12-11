const AMOUNT = /^(\d*)(?:[.,](\d{1,2}))?$/;

// Money typed by a person ("12,50", "$8") to integer cents. The text is split into its
// integer and decimal parts instead of multiplying a float, so no amount drifts by a cent.
export function parseMoneyToCents(value, maximum = Number.MAX_SAFE_INTEGER) {
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/^\$\s*/, "");
  const match = AMOUNT.exec(cleaned);
  if (!match || (!match[1] && !match[2])) return null;
  const dollars = Number(match[1] || "0");
  const cents = Number((match[2] || "0").padEnd(2, "0"));
  const total = dollars * 100 + cents;
  return Number.isSafeInteger(total) && total <= maximum ? total : null;
}

export function centsToInput(cents) {
  if (!Number.isFinite(cents)) return "";
  return (cents / 100).toFixed(2);
}
