import { specKey } from "../shared/specs.mjs";

function index(run) {
  const tests = new Map();
  for (const test of run.tests) {
    const file = specKey(test.file, run.projectRoot);
    const key = JSON.stringify([file, test.titlePath]);
    const entry = tests.get(key) || { file, title: test.titlePath.join(" › "), tests: [] };
    entry.tests.push(test);
    tests.set(key, entry);
  }
  return tests;
}

const executed = test => ["passed", "failed"].includes(test.status);
const flaky = test => test.status === "passed" && test.retry > 0;
const link = test => test && { status: flaky(test) ? "flaky" : test.status, id: test.id, retry: test.retry, title: test.title };

export function compareRuns(run, baseline) {
  if (run.projectRoot !== baseline.projectRoot || run.id === baseline.id)
    throw new Error("Choose another run of the same project.");
  const current = index(run);
  const prior = index(baseline);
  const rows = [];
  for (const key of new Set([...current.keys(), ...prior.keys()])) {
    const a = current.get(key);
    const b = prior.get(key);
    const now = a?.tests[0];
    const before = b?.tests[0];
    const ambiguous = a?.tests.length > 1 || b?.tests.length > 1;
    let label;
    if (ambiguous) label = "Ambiguous title";
    else if (!before) label = "Current only";
    else if (!now) label = "Baseline only";
    else if (now.status === "running") label = "Running";
    else if (!executed(now) || !executed(before)) label = "Not executed in both";
    else if (now.status === "failed")
      label = before.status === "failed" ? "Still failing" : "New failure";
    else if (flaky(now) && !flaky(before)) label = "Became flaky";
    else if (before.status === "failed") label = "Fixed";
    else continue;
    const { file, title } = a || b;
    rows.push({ file, title, label, current: !ambiguous ? link(now) : undefined,
      baseline: !ambiguous ? link(before) : undefined });
  }
  return rows;
}
