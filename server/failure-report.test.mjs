import test from "node:test";
import assert from "node:assert/strict";
import { failureReport } from "./failure-report.mjs";

const failure = {
  status: "failed", titlePath: ["Cart", "saves"], file: "/app/cart.cy.js",
  retry: 2, error: { message: "Expected 2 items", stack: "at cart.cy.js:12:8" },
};
const run = {
  id: "batch1", projectRoot: "/app", status: "interrupted", mode: "headed",
  browser: "chrome", failed: 2, tests: [failure, { ...failure, status: "passed" }],
  errors: ["Compilation failed\nAuthorization: Bearer abc\nhttps://me:pwd@example.com/path?key=xyz"],
};
test("failure reports exclude recovered retries and separate incomplete diagnostics", () => {
  const report = failureReport(run);
  assert.match(report, /Execution incomplete/);
  assert.match(report, /details are unavailable/);
  assert.match(report, /Compilation failed/);
  assert.match(report, /cart.cy.js · retries 2/);
  assert.match(report, /Expected 2 items\nat cart.cy.js:12:8/);
  assert.equal(report.match(/Cart › saves/g).length, 1);
  assert.doesNotMatch(report, /abc|pwd|xyz|\/app\//);
});

test("large reports explicitly flag omitted content", () => {
  const report = failureReport({ ...run, tests: Array(5000).fill(failure) });
  assert.ok(report.length < 33000);
  assert.match(report, /truncated/);
});
