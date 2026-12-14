import test from "node:test";
import assert from "node:assert/strict";
import { compareRuns } from "./compare.mjs";

test("a running test is distinct from a skip and disappears after an unchanged pass", () => {
  const run = (id, status) => ({ id, projectRoot: "/project",
    tests: [{ file: "a.cy.js", titlePath: ["checkout"], status }] });
  const baseline = run("before", "passed");
  assert.equal(compareRuns(run("now", "running"), baseline)[0].label, "Running");
  assert.deepEqual(compareRuns(run("now", "passed"), baseline), []);
});

test("comparison does not call absent, ambiguous or skipped failures fixed", () => {
  const make = (id, statuses) => ({ projectRoot: "/project", id,
    tests: statuses.map((status, i) => ({ file: id === "old" ? "/project/a" : "a",
      titlePath: ["suite", String(i)], id: String(i), status, retry: i === 3 ? 1 : 0 })) });
  const a = make("new", ["failed","passed","failed","passed","skipped","passed"]);
  const b = make("old", ["passed","failed","failed","failed","failed","failed","failed"]);
  a.tests.push(a.tests[5]);
  const rows = compareRuns(a, b);
  assert.deepEqual(rows.map(row => row.label), ["New failure","Fixed","Still failing",
    "Became flaky","Not executed in both","Ambiguous title","Baseline only"]);
  assert.equal(rows[5].current, undefined);
  assert.equal(rows[6].baseline.id, "6");
  assert.throws(() => compareRuns(a, { ...b, projectRoot: "/other" }));
});
