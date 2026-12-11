import { formatSeriesLabel } from "./financePeriods.js";
import { parseMoneyToCents } from "./moneyInput.js";

export const EXPENSE_CATEGORIES = [
  { value: "insumos", label: "Insumos" },
  { value: "sueldos", label: "Sueldos" },
  { value: "servicios", label: "Servicios" },
  { value: "arriendo", label: "Arriendo" },
  { value: "mantenimiento", label: "Mantenimiento" },
  { value: "otros", label: "Otros" },
];

// One million dollars: well above any single expense of the restaurant, low enough to catch typos.
export const MAX_EXPENSE_CENTS = 100_000_000;
export const MAX_DESCRIPTION_LENGTH = 200;
export const MAX_VOID_REASON_LENGTH = 500;
const TOP_PRODUCTS_SHOWN = 5;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const categoryLabels = Object.fromEntries(
  EXPENSE_CATEGORIES.map(({ value, label }) => [value, label]),
);

export function expenseCategoryLabel(category) {
  return categoryLabels[category] ?? categoryLabels.otros;
}

const cents = (value) => (Number.isFinite(value) ? value : 0);

function mapSeries(series) {
  const points = Array.isArray(series) ? series : [];
  const peak = Math.max(
    0,
    ...points.map((point) =>
      Math.max(cents(point.incomeCents), cents(point.expensesCents)),
    ),
  );
  return points.map((point) => ({
    key: String(point.period),
    label: formatSeriesLabel(point.period),
    incomeCents: cents(point.incomeCents),
    expensesCents: cents(point.expensesCents),
    netCents: cents(point.netCents),
    incomeRatio: peak ? cents(point.incomeCents) / peak : 0,
    expensesRatio: peak ? cents(point.expensesCents) / peak : 0,
  }));
}

function mapCategories(categories) {
  const items = (Array.isArray(categories) ? categories : [])
    .map(({ category, amountCents }) => ({
      category,
      label: expenseCategoryLabel(category),
      amountCents: cents(amountCents),
    }))
    .filter(({ amountCents }) => amountCents > 0)
    .sort((a, b) => b.amountCents - a.amountCents);
  const total = items.reduce((sum, item) => sum + item.amountCents, 0);
  return items.map((item) => ({
    ...item,
    share: total ? item.amountCents / total : 0,
  }));
}

function mapTopProducts(products) {
  return (Array.isArray(products) ? products : [])
    .slice(0, TOP_PRODUCTS_SHOWN)
    .map((product) => ({
      productId: product.productId,
      name: product.name,
      quantity: cents(product.quantity),
      revenueCents: cents(product.revenueCents),
    }));
}

export function mapFinanceSummary(raw) {
  const totals = raw?.totals ?? {};
  const netCents = cents(totals.netCents);
  return {
    currency: raw?.currency || "USD",
    totals: {
      incomeCents: cents(totals.incomeCents),
      cashIncomeCents: cents(totals.cashIncomeCents),
      transferIncomeCents: cents(totals.transferIncomeCents),
      refundsCents: cents(totals.refundsCents),
      expensesCents: cents(totals.expensesCents),
      netCents,
      ordersCount: cents(totals.ordersCount),
    },
    isLoss: netCents < 0,
    series: mapSeries(raw?.series),
    expensesByCategory: mapCategories(raw?.expensesByCategory),
    topProducts: mapTopProducts(raw?.topProducts),
  };
}

export function mapExpense(item) {
  return {
    id: item.id,
    category: item.category,
    categoryLabel: expenseCategoryLabel(item.category),
    amountCents: cents(item.amountCents),
    date: item.date,
    description:
      typeof item.description === "string" ? item.description.trim() : "",
    voided: Boolean(item.voidedAt),
    voidReason: item.voidReason || "",
  };
}

function isRealDate(value) {
  const match = ISO_DATE.exec(value || "");
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function validateDate(date, today) {
  if (!isRealDate(date)) return "Elige una fecha válida.";
  // ISO dates compare correctly as text.
  if (date > today) return "La fecha no puede ser posterior a hoy.";
  return "";
}

export function validateExpenseForm(
  { category, amount, date, description },
  today,
) {
  const errors = {};
  if (!categoryLabels[category]) errors.category = "Elige una categoría.";
  const amountCents = parseMoneyToCents(amount, MAX_EXPENSE_CENTS);
  if (!amountCents)
    errors.amount = "Ingresa un monto mayor a $0,00, con hasta dos decimales.";
  const dateError = validateDate(date, today);
  if (dateError) errors.date = dateError;
  const note = (description || "").trim();
  if (note.length > MAX_DESCRIPTION_LENGTH)
    errors.description = `La nota admite hasta ${MAX_DESCRIPTION_LENGTH} caracteres.`;
  if (Object.keys(errors).length) return { errors };
  return {
    body: {
      category,
      amountCents,
      date,
      ...(note ? { description: note } : {}),
    },
  };
}

export function validateVoidReason(reason) {
  const text = (reason || "").trim();
  if (!text || text.length > MAX_VOID_REASON_LENGTH)
    return `Escribe el motivo (hasta ${MAX_VOID_REASON_LENGTH} caracteres).`;
  return "";
}
