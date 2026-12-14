import test from "node:test";
import assert from "node:assert/strict";
import { estimateBatch } from "./batch.mjs";
import { remainingTime } from "../shared/progress.mjs";

test("estimates cover only remaining suites with comparable complete history", () => {
  const start = new Date(0).toISOString();
  const run = { id: "now", status: "running", projectRoot: "/project", browser: "chrome",
    mode: "headed", batch: { file: "a" }, startedAt: start, updatedAt: start };
  const sample = (file, ms) => ({ ...run, id: file + ms, status: "failed",
    batch: { file, outcome: "failed" }, endedAt: new Date(ms).toISOString() });
  const history = [sample("a", 60000), sample("a", 120000), sample("other", 999999),
    { ...sample("b", 100), status: "interrupted" },
    { ...sample("b", 500), browser: "electron" },
    { ...sample("b", 500), mode: "headless" }];
  assert.equal(estimateBatch(run, ["a", "b"], history), undefined);
  history.push(sample("b", 60000));
  run.estimate = estimateBatch(run, ["a", "b"], history);
  assert.deepEqual(run.estimate, { current: 90000, remaining: 60000 });
  assert.equal(remainingTime(run, 30000), "About 2 min left");
  assert.equal(remainingTime(run, 90001), "Estimate unavailable");
  assert.equal(remainingTime(run, 180000), null);
  assert.equal(remainingTime({ ...run, status: "passed" }, 1000), null);
});
