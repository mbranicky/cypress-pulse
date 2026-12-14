import test from "node:test";
import assert from "node:assert/strict";
import { dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { failedFiles, replay } from "./rerun.mjs";

test("reruns select a failing file once and omit passed or skipped files", () => {
  const file = fileURLToPath(import.meta.url);
  const run = { projectRoot: dirname(file), tests: [
    { file, status: "failed" }, { file: basename(file), status: "failed" },
    { file: "ignored", status: "skipped" }, { file: "not-selected", status: "passed" },
  ] };
  assert.deepEqual(failedFiles(run), [basename(file)]);
});

test("rerun refuses interactive or unreconstructable history before launch", async () => {
  await assert.rejects(replay({ source: "interactive" }), /Tap/);
  await assert.rejects(replay({ source: "batch" }), /Original options unavailable/);
});
