import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { batchProgress } from "../shared/progress.mjs";
import { planBatch, beginSuite, finishSuite, suiteProgress } from "./batch.mjs";

test("sequential plans retain unique results across failures, stops and reruns", t => {
  const state = realpathSync(mkdtempSync(join(tmpdir(), "pulse-plan-")));
  t.after(() => rmSync(state, { recursive: true, force: true }));
  const project = join(state, "project");
  mkdirSync(project);
  const files = Array.from({ length: 50 }, (_, i) => "checkout " + i + ".cy.js");
  for (const file of files) writeFileSync(join(project, file), "");
  const id = planBatch(state, project, files);
  const start = slot => beginSuite(state, project, id, String(slot));
  const end = (batch, failures) => suiteProgress(batch, [
    { kind: "spec.end", data: { file: batch.file, stats: { failures } } },
  ]);
  for (let i = 1; i <= 22; i++) finishSuite(state, end(start(i), Number(i === 3)));
  const current = start(23);
  assert.deepEqual(batchProgress({ batch: current, status: "running" }), {
    title: "Running suite 23 of 50",
    counts: "22 completed · 27 queued",
    incomplete: false,
  });
  const stopped = batchProgress({ batch: current, status: "interrupted" });
  assert.equal(stopped.incomplete, true);
  assert.equal(stopped.counts, "22 completed · 28 remaining");
  assert.equal(batchProgress({ batch: start(3), status: "running" }).counts,
    "22 completed · 28 queued");
  assert.equal(current.position, 23);
  assert.equal(current.file, files[22]);
  assert.equal(current.total, 50);
  assert.equal(current.completed, 22);
  assert.equal(current.failed, 1);
  assert.equal(suiteProgress(current, []).completed, 22);
  assert.equal(suiteProgress(current, [
    { kind: "spec.end", data: { file: files[22], error: "Compilation failed" } },
  ]).completed, 22);
  finishSuite(state, end(start(3), 0));
  assert.equal(start(23).completed, 22);
  assert.equal(start(23).failed, 0);
  assert.equal(current.failed, 1);
  assert.equal(beginSuite(state, project, planBatch(state, project, files), "1").completed, 0);
  assert.throws(() => beginSuite(state, state, id, "1"), /another project/);
  assert.throws(() => start(51), /outside/);
  assert.throws(() => planBatch(state, project, [files[0], "./" + files[0]]), /unique/);
});
