import test from "node:test";
import assert from "node:assert/strict";
import { matchesTest, resultCounts } from "../shared/search.mjs";

test("run badges match filters beyond the detail limit and exclude queued tests", () => {
  const tests = [
    ...Array.from({ length: 301 }, () => ({ status: "failed", retry: 2 })),
    { status: "passed", retry: 3 },
    { status: "pending" },
    { status: "skipped" },
    { status: "running" },
    { status: "passed", retry: 0 },
  ];
  assert.deepEqual(resultCounts([]), { failed: 0, flaky: 0, skipped: 0 });
  assert.deepEqual(resultCounts(tests, true), { failed: 301, flaky: 1, skipped: 1 });
  assert.equal(resultCounts(tests).skipped, 2);
  for (const [filter, count] of Object.entries(resultCounts(tests)))
    assert.equal(tests.filter(t => matchesTest(t, "", filter)).length, count);
});

test("search matches file paths and full suite titles case-insensitively with status filters", () => {
  const value = {
    file: "cypress/e2e/Checkout.cy.ts",
    titlePath: ["Saved cart", "restores an order"],
    status: "passed",
    retry: 1,
  };
  assert.equal(matchesTest(value, "CHECKOUT.cy"), true);
  assert.equal(matchesTest(value, "cart restores"), true);
  assert.equal(matchesTest(value, "saved CART", "flaky"), true);
  assert.equal(matchesTest(value, "saved", "failed"), false);
  assert.equal(matchesTest(value, "does not exist"), false);
  assert.equal(matchesTest(value, ".*"), false);
  assert.equal(
    matchesTest({ ...value, status: "pending" }, "order", "skipped"),
    true,
  );
  assert.equal(
    matchesTest({ ...value, status: "pending" }, "order", "skipped", true),
    false,
  );
  assert.equal(
    matchesTest({ ...value, status: "skipped" }, "order", "skipped", true),
    true,
  );
});
