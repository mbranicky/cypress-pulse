import test from "node:test";
import assert from "node:assert/strict";
import { attentionSummary } from "../shared/specs.mjs";

test("attention groups outcomes by file and prioritizes failure over retry", () => {
  const run = { projectRoot: "/project", tests: [] };
  assert.deepEqual(attentionSummary(run), []);
  run.status = "interrupted";
  run.activeSpec = "b.cy.js";
  run.tests.push(
    { file: "a.cy.js", status: "passed", retry: 3, id: "flaky" },
    { file: "/project/a.cy.js", status: "failed", retry: 2, id: "failure" },
    { file: "c.cy.js", status: "passed", retry: 0 },
  );
  const items = attentionSummary(run);
  assert.equal(items.length, 2);
  assert.equal(items[0].first.id, "failure");
  assert.equal(items[0].failed, 1);
  assert.equal(items[0].flaky, 1);
  assert.equal(items[1].interrupted, true);
  assert.equal(items[1].failed, 0);
});
