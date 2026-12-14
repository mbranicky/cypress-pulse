import test from "node:test";
import assert from "node:assert/strict";
import { inactivity, observeProgress } from "../shared/progress.mjs";

test("unchanged Tap polling cannot conceal inactivity and retries reset it", () => {
  const prior = { source: "interactive", id: "session", status: "running",
    updatedAt: new Date(0).toISOString(), tests: [
      { id: "a", titlePath: ["completed"], status: "passed" },
      { id: "b", titlePath: ["current"], status: "running", retry: 0 },
    ] };
  const poll = { ...prior, updatedAt: new Date(180000).toISOString() };
  observeProgress(poll, prior);
  assert.deepEqual(poll.activity, { current: "current", last: "completed" });
  assert.equal(inactivity(poll, 179999), null);
  assert.equal(inactivity(poll, 180000), 180000);
  const retry = structuredClone(poll);
  retry.updatedAt = new Date(180001).toISOString();
  retry.tests[1].retry++;
  observeProgress(retry, poll);
  assert.equal(inactivity(retry, 180002), null);
  for (const status of ["disconnected", "passed", "interrupted", "failed"])
    assert.equal(inactivity({ ...prior, status }, 999999), null);
  assert.equal(inactivity({ ...prior, batch: { outcome: "failed" } }, 999999), null);
});
