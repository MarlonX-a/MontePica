import assert from "node:assert/strict";
import { test } from "node:test";
import { centsToInput, parseMoneyToCents } from "./moneyInput.js";

test("parses whole dollars and decimals with dot or comma", () => {
  assert.equal(parseMoneyToCents("12"), 1200);
  assert.equal(parseMoneyToCents("12.5"), 1250);
  assert.equal(parseMoneyToCents("12,50"), 1250);
  assert.equal(parseMoneyToCents("0.07"), 7);
  assert.equal(parseMoneyToCents(".5"), 50);
});

test("ignores surrounding spaces and a leading dollar sign", () => {
  assert.equal(parseMoneyToCents("  $ 8,25 "), 825);
});

test("rejects empty, negative, non numeric and more than two decimals", () => {
  for (const value of [
    "",
    "   ",
    "-3",
    "abc",
    "1.234",
    "1,2,3",
    "1.2.3",
    "1e3",
    ".",
    null,
    undefined,
  ]) {
    assert.equal(parseMoneyToCents(value), null, String(value));
  }
});

test("rejects amounts above the given maximum", () => {
  assert.equal(parseMoneyToCents("100.01", 10000), null);
  assert.equal(parseMoneyToCents("100", 10000), 10000);
});

test("avoids floating point drift on every cent value (property)", () => {
  for (let cents = 0; cents <= 200000; cents += 7) {
    const text = `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
    assert.equal(parseMoneyToCents(text), cents, text);
    assert.equal(parseMoneyToCents(text.replace(".", ",")), cents, text);
  }
});

test("formats cents back to an editable amount", () => {
  assert.equal(centsToInput(1250), "12.50");
  assert.equal(centsToInput(7), "0.07");
  assert.equal(centsToInput(null), "");
});
