export function specKey(file, projectRoot = "") {
  const path = file.replace(/\\/g, "/").replace(/^\.\//, "");
  const root = projectRoot.replace(/\\/g, "/").replace(/\/$/, "");
  return root && path.startsWith(`${root}/`)
    ? path.slice(root.length + 1)
    : path;
}

/** @param {import('./rpc').PulseRun} run @returns {import('./rpc').PulseSpec[]} */
export function summarizeSpecs(run) {
  const groups = new Map();
  const active = specKey(run.activeSpec, run.projectRoot);
  const live = ["starting", "running"].includes(run.status);
  const group = (file) => {
    const key = specKey(file, run.projectRoot);
    if (!groups.has(key))
      groups.set(key, {
        file: key,
        status: "empty",
        observed: 0,
        passed: 0,
        failed: 0,
        pending: 0,
        skipped: 0,
        running: 0,
        queued: 0,
        retries: 0,
        flaky: 0,
      });
    return groups.get(key);
  };
  for (const test of run.tests) {
    const item = group(test.file);
    item.observed++;
    const state =
      (live || run.status === "disconnected") && run.source === "interactive" && test.status === "pending"
        ? "queued"
        : test.status;
    if (
      ["passed", "failed", "pending", "skipped", "running", "queued"].includes(
        state,
      )
    )
      item[state]++;
    item.retries += test.retry > 0 ? 1 : 0;
    item.flaky += test.status === "passed" && test.retry > 0 ? 1 : 0;
  }
  if (active) group(active);
  for (const artifact of run.artifacts) if (artifact.file) group(artifact.file);
  for (const item of groups.values()) {
    item.status =
      live && (item.file === active || item.running > 0)
        ? "running"
        : item.failed > 0
          ? "failed"
          : item.passed > 0
            ? "passed"
            : "empty";
    if (item.file === active && ["error", "interrupted"].includes(run.status))
      item.status = run.status;
  }
  const rank = (status) =>
    status === "running" ? 0 : ["failed", "error"].includes(status) ? 1 : 2;
  return [...groups.values()].sort(
    (a, b) => rank(a.status) - rank(b.status) || a.file.localeCompare(b.file),
  );
}

export function attentionSummary(run) {
  const files = new Map();
  const group = file => {
    const key = specKey(file, run.projectRoot);
    if (!files.has(key)) files.set(key, { file: key, failed: 0, flaky: 0, interrupted: false });
    return files.get(key);
  };
  for (const test of run.tests) {
    const failed = test.status === "failed";
    const flaky = test.status === "passed" && test.retry > 0;
    if (!failed && !flaky && test.status !== "interrupted") continue;
    const item = group(test.file);
    if (failed) item.failed++;
    if (flaky) item.flaky++;
    if (test.status === "interrupted") item.interrupted = true;
    if (!item.first || (failed && item.first.status !== "failed")) {
      const { id, title, status, retry } = test;
      item.first = { id, title, status, retry };
    }
  }
  if (run.status === "interrupted" && (run.activeSpec || run.batch?.file))
    group(run.activeSpec || run.batch.file).interrupted = true;
  return Array.from(files.values()).sort((a, b) => b.failed - a.failed ||
    Number(b.interrupted) - Number(a.interrupted) || b.flaky - a.flaky);
}

/** @param {import('./rpc').PulseRun} current @param {import('./rpc').PulseRun[]} runs */
export function earlierRuns(current, runs) {
  const files = new Set(current.comparisonFiles);
  return runs.flatMap(run => {
    if (run.projectRoot !== current.projectRoot || run.id === current.id ||
        !run.startedAt || run.startedAt >= (current.startedAt || "") ||
        !run.endedAt && ["starting", "running"].includes(run.status)) return [];
    const shared = (run.comparisonFiles || []).filter(file => files.has(file));
    if (!shared.length) return [];
    const exact = shared.length === files.size && shared.length === run.comparisonFiles?.length;
    return [{ run, shared, exact }];
  }).sort((a, b) =>
    Number(b.run.id === current.rerunOf) - Number(a.run.id === current.rerunOf) ||
    Number(b.exact) - Number(a.exact) ||
    b.shared.length - a.shared.length ||
    Number(b.run.browser === current.browser) - Number(a.run.browser === current.browser) ||
    b.run.startedAt.localeCompare(a.run.startedAt));
}
