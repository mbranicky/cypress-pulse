import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { canonical, worktreeRoot } from "./environment.mjs";

export function planBatch(state, project, paths) {
  if (!paths.length) throw new Error("Provide the ordered spec files after --.");
  const files = paths.map(path => {
    const absolute = canonical(resolve(project, path));
    const file = relative(project, absolute).split(sep).join("/");
    if (isAbsolute(file) || file.startsWith("../") || !statSync(absolute).isFile() ||
        /[,*?[\]{}()!]/.test(file) || file.startsWith("-"))
      throw new Error("Expected a literal spec file inside the project: " + path);
    return file;
  });
  if (new Set(files).size !== files.length)
    throw new Error("Each planned spec must be unique.");
  const id = randomUUID();
  const directory = join(state, "batches", id);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  writeFileSync(join(directory, "plan.json"), JSON.stringify({
    project, workspace: worktreeRoot(project), files,
  }), { mode: 0o600, flag: "wx" });
  return id;
}

// Each sequential launch keeps its own snapshot, independent of history limits.
export function beginSuite(state, project, id, slot) {
  if (!/^[a-f0-9-]{36}$/.test(id || "") || !/^[1-9]\d*$/.test(slot || ""))
    throw new Error("Supply --batch ID and a one-based --suite number.");
  const directory = join(state, "batches", id);
  const plan = JSON.parse(readFileSync(join(directory, "plan.json"), "utf8"));
  if (project !== plan.project || worktreeRoot(project) !== plan.workspace)
    throw new Error("Batch belongs to another project or workspace.");
  const position = Number(slot);
  const file = plan.files[position - 1];
  if (!file) throw new Error("Suite position is outside the plan.");
  const outcomes = readdirSync(directory).filter(name => /^\d+\.(passed|failed)$/.test(name));
  return {
    id, file, position, total: plan.files.length,
    completed: outcomes.length,
    failed: outcomes.filter(name => name.endsWith(".failed")).length,
    previous: outcomes.find(name => name.startsWith(slot + "."))?.split(".")[1],
  };
}

export function finishSuite(state, batch) {
  const base = join(state, "batches", batch.id, String(batch.position));
  const target = base + "." + batch.outcome;
  if (batch.previous) renameSync(base + "." + batch.previous, target);
  else writeFileSync(target, "", { mode: 0o600 });
}

export function suiteProgress(batch, records) {
  const end = records.findLast(r => r.kind === "spec.end" &&
    r.data.file.replaceAll("\\", "/") === batch.file);
  if (!end || end.data.error) return batch;
  const failed = end.data.stats?.failures > 0 ||
    end.data.tests?.some(test => test.state === "failed");
  return {
    ...batch,
    outcome: failed ? "failed" : "passed",
    completed: batch.completed + (batch.previous ? 0 : 1),
    failed: batch.failed - Number(batch.previous === "failed") + (failed ? 1 : 0),
  };
}

// Only finished single-suite runs provide comparable wall-clock samples.
export function estimateBatch(run, pending, history) {
  const samples = new Map();
  for (const prior of history) {
    if (!prior.batch?.outcome || prior.projectRoot !== run.projectRoot ||
        prior.browser !== run.browser || prior.mode !== run.mode ||
        prior.testingType !== run.testingType || prior.cypressVersion !== run.cypressVersion ||
        !["passed", "failed"].includes(prior.status) || prior.id === run.id) continue;
    const duration = Date.parse(prior.endedAt) - Date.parse(prior.startedAt);
    if (!(duration > 0)) continue;
    const file = prior.batch.file;
    const values = samples.get(file) || [];
    values.push(duration);
    samples.set(file, values);
  }
  let remaining = 0;
  let current = 0;
  for (const file of pending) {
    const values = samples.get(file);
    if (!values?.length) return undefined;
    values.sort((a, b) => a - b);
    const middle = Math.floor(values.length / 2);
    const median = (values[middle] + values[values.length - 1 - middle]) / 2;
    if (file === run.batch.file) current = median;
    else remaining += median;
  }
  return current ? { current, remaining } : undefined;
}
