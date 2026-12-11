// Dollars with up to two decimals, comma or dot as separator ("12,50", "12.5", "$20").
const CASH_PATTERN = /^(\d+)(?:[.,](\d{1,2}))?$/;

export function parseCashCents(value) {
  if (typeof value !== "string") return null;
  const match = value.replace(/[\s$]/g, "").match(CASH_PATTERN);
  if (!match) return null;
  // Integer math on the parts avoids float drift ("0.29" * 100 = 28.999…).
  const cents =
    Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  return cents > 0 && Number.isSafeInteger(cents) ? cents : null;
}

// Rounding steps that match how people pay: $5, $10, $50 and $100.
const SUGGESTION_STEPS_CENTS = [500, 1000, 5000, 10000];
const MAX_BILL_SUGGESTIONS = 3;

// Exact amount first, then the next round amounts a client would hand over.
export function cashSuggestions(dueCents) {
  if (!(dueCents > 0)) return [];
  const bills = SUGGESTION_STEPS_CENTS.map(
    (step) => Math.ceil(dueCents / step) * step,
  ).filter((amount) => amount > dueCents);
  return [dueCents, ...new Set(bills)].slice(0, MAX_BILL_SUGGESTIONS + 1);
}

export function cashChange(dueCents, receivedCents) {
  const received = Number.isSafeInteger(receivedCents) ? receivedCents : 0;
  if (received >= dueCents) {
    return {
      isEnough: true,
      changeCents: received - dueCents,
      missingCents: 0,
    };
  }
  return { isEnough: false, changeCents: 0, missingCents: dueCents - received };
}
