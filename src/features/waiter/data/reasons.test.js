import { test } from "node:test";
import assert from "node:assert/strict";
import { QUICK_REASONS, validReason } from "./reasons.js";

test("a reason is trimmed before it is sent", () => {
  assert.equal(validReason("  No está en la mesa  "), "No está en la mesa");
});

test("an empty reason or one over 500 characters is not valid", () => {
  assert.equal(validReason("   "), null);
  assert.equal(validReason(undefined), null);
  assert.equal(validReason("x".repeat(501)), null);
  assert.equal(validReason("x".repeat(500)), "x".repeat(500));
});

test("every decision that needs a reason offers quick reasons", () => {
  for (const kind of ["participant", "order", "transfer", "cancellation"]) {
    assert.ok(QUICK_REASONS[kind].length >= 2, kind);
  }
});
