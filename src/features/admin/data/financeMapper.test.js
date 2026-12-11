import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EXPENSE_CATEGORIES,
  expenseCategoryLabel,
  mapExpense,
  mapFinanceSummary,
  MAX_EXPENSE_CENTS,
  validateExpenseForm,
  validateVoidReason,
} from "./financeMapper.js";

const summary = {
  from: "2026-12-07",
  to: "2026-12-10",
  currency: "USD",
  totals: {
    incomeCents: 52000,
    cashIncomeCents: 30000,
    transferIncomeCents: 22000,
    refundsCents: 1000,
    expensesCents: 18000,
    netCents: 34000,
    ordersCount: 41,
  },
  series: [
    {
      period: "2026-12-07",
      incomeCents: 20000,
      expensesCents: 5000,
      netCents: 15000,
    },
    {
      period: "2026-12-08",
      incomeCents: 32000,
      expensesCents: 13000,
      netCents: 19000,
    },
  ],
  expensesByCategory: [
    { category: "servicios", amountCents: 3000 },
    { category: "insumos", amountCents: 15000 },
    { category: "otros", amountCents: 0 },
  ],
  topProducts: Array.from({ length: 7 }, (_, index) => ({
    productId: `p${index}`,
    name: `Ceviche ${index}`,
    quantity: 10 - index,
    revenueCents: 1000 * (10 - index),
  })),
};

test("lists the six fixed expense categories in Spanish", () => {
  assert.deepEqual(
    EXPENSE_CATEGORIES.map(({ value }) => value),
    ["insumos", "sueldos", "servicios", "arriendo", "mantenimiento", "otros"],
  );
  assert.equal(expenseCategoryLabel("arriendo"), "Arriendo");
  assert.equal(expenseCategoryLabel("desconocida"), "Otros");
});

test("keeps the headline totals", () => {
  const mapped = mapFinanceSummary(summary);
  assert.equal(mapped.currency, "USD");
  assert.equal(mapped.totals.incomeCents, 52000);
  assert.equal(mapped.totals.expensesCents, 18000);
  assert.equal(mapped.totals.netCents, 34000);
  assert.equal(mapped.totals.ordersCount, 41);
});

test("missing totals become zero so the cards never show NaN", () => {
  const mapped = mapFinanceSummary({ totals: { incomeCents: 100 } });
  assert.equal(mapped.totals.expensesCents, 0);
  assert.equal(mapped.totals.netCents, 0);
  assert.equal(mapped.currency, "USD");
  assert.deepEqual(mapped.series, []);
  assert.deepEqual(mapped.expensesByCategory, []);
  assert.deepEqual(mapped.topProducts, []);
});

test("a negative net is kept as a loss", () => {
  assert.equal(
    mapFinanceSummary({ totals: { netCents: -2500 } }).totals.netCents,
    -2500,
  );
  assert.equal(mapFinanceSummary({ totals: { netCents: -2500 } }).isLoss, true);
  assert.equal(mapFinanceSummary(summary).isLoss, false);
});

test("scales the series bars against the largest income or expense", () => {
  const [first, second] = mapFinanceSummary(summary).series;
  assert.equal(first.label, "7 dic");
  assert.equal(first.incomeRatio, 20000 / 32000);
  assert.equal(first.expensesRatio, 5000 / 32000);
  assert.equal(second.incomeRatio, 1);
});

test("an all-zero series has zero-height bars", () => {
  const [point] = mapFinanceSummary({
    series: [
      { period: "2026-12-07", incomeCents: 0, expensesCents: 0, netCents: 0 },
    ],
  }).series;
  assert.equal(point.incomeRatio, 0);
  assert.equal(point.expensesRatio, 0);
});

test("orders expenses by category from largest, drops empty ones and computes their share", () => {
  const categories = mapFinanceSummary(summary).expensesByCategory;
  assert.deepEqual(
    categories.map(({ category }) => category),
    ["insumos", "servicios"],
  );
  assert.equal(categories[0].label, "Insumos");
  assert.equal(categories[0].share, 15000 / 18000);
});

test("shows only the five best-selling products", () => {
  const products = mapFinanceSummary(summary).topProducts;
  assert.equal(products.length, 5);
  assert.equal(products[0].name, "Ceviche 0");
});

test("maps an expense and marks voided ones", () => {
  const expense = mapExpense({
    id: "e1",
    category: "insumos",
    amountCents: 1250,
    date: "2026-12-10",
    description: "  Camarón  ",
    createdAt: "2026-12-10T15:00:00Z",
    voidedAt: "2026-12-10T16:00:00Z",
    voidReason: "Duplicado",
  });
  assert.equal(expense.categoryLabel, "Insumos");
  assert.equal(expense.description, "Camarón");
  assert.equal(expense.voided, true);
  assert.equal(expense.voidReason, "Duplicado");
  assert.equal(
    mapExpense({
      id: "e2",
      category: "otros",
      amountCents: 1,
      date: "2026-12-10",
      voidedAt: null,
    }).voided,
    false,
  );
});

const today = "2026-12-10";
const valid = {
  category: "insumos",
  amount: "12,50",
  date: today,
  description: " Limones ",
};

test("builds the request body in cents with a trimmed description", () => {
  assert.deepEqual(validateExpenseForm(valid, today), {
    body: {
      category: "insumos",
      amountCents: 1250,
      date: today,
      description: "Limones",
    },
  });
});

test("leaves out an empty description", () => {
  assert.deepEqual(
    validateExpenseForm({ ...valid, description: "   " }, today).body,
    {
      category: "insumos",
      amountCents: 1250,
      date: today,
    },
  );
});

test("requires a category from the fixed list", () => {
  assert.ok(
    validateExpenseForm({ ...valid, category: "" }, today).errors.category,
  );
  assert.ok(
    validateExpenseForm({ ...valid, category: "viajes" }, today).errors
      .category,
  );
});

test("requires an amount above zero and within the limit", () => {
  assert.ok(validateExpenseForm({ ...valid, amount: "" }, today).errors.amount);
  assert.ok(
    validateExpenseForm({ ...valid, amount: "0" }, today).errors.amount,
  );
  assert.ok(
    validateExpenseForm({ ...valid, amount: "1.999" }, today).errors.amount,
  );
  const overLimit = `${MAX_EXPENSE_CENTS / 100 + 1}`;
  assert.ok(
    validateExpenseForm({ ...valid, amount: overLimit }, today).errors.amount,
  );
  assert.equal(
    validateExpenseForm({ ...valid, amount: "0.01" }, today).body.amountCents,
    1,
  );
});

test("rejects invalid or future dates and accepts past ones", () => {
  assert.ok(
    validateExpenseForm({ ...valid, date: "2026-02-30" }, today).errors.date,
  );
  assert.ok(
    validateExpenseForm({ ...valid, date: "10/12/2026" }, today).errors.date,
  );
  assert.ok(
    validateExpenseForm({ ...valid, date: "2026-12-11" }, today).errors.date,
  );
  assert.equal(
    validateExpenseForm({ ...valid, date: "2026-11-30" }, today).body.date,
    "2026-11-30",
  );
});

test("limits the description length", () => {
  assert.ok(
    validateExpenseForm({ ...valid, description: "a".repeat(201) }, today)
      .errors.description,
  );
  assert.ok(
    validateExpenseForm({ ...valid, description: "a".repeat(200) }, today).body,
  );
});

test("reports every invalid field at once", () => {
  const { errors } = validateExpenseForm(
    { category: "", amount: "x", date: "", description: "" },
    today,
  );
  assert.deepEqual(Object.keys(errors).sort(), ["amount", "category", "date"]);
});

test("a void needs a reason between 1 and 500 characters", () => {
  assert.ok(validateVoidReason("   "));
  assert.ok(validateVoidReason("a".repeat(501)));
  assert.equal(validateVoidReason(" Registrado dos veces "), "");
});
