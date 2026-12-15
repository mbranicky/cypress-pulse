/** Flaky passes are a subset of passed tests, never additional completed tests. */
export function testProgress(run) {
  const completed = run.passed + run.failed + run.pending + run.skipped;
  const flaky = Math.min(run.passed, run.flaky || 0);
  const total = Math.max(completed, run.totalTests || 0);
  return {
    completed,
    total,
    known: !run.testTotalComplete,
    segments: [
      { status: "passed", count: run.passed - flaky },
      { status: "flaky", count: flaky },
      { status: "failed", count: run.failed },
      { status: "pending", count: run.pending },
      { status: "skipped", count: run.skipped },
    ],
  };
}

export function batchProgress(run) {
  const batch = run.batch;
  if (!batch) return null;
  const active = ["starting", "running"].includes(run.status) && !batch.outcome;
  const action = active ? (batch.previous ? "Rerunning" : "Running") : "Batch";
  const remaining = batch.total - batch.completed - (active && !batch.previous ? 1 : 0);
  return {
    title: `${action} suite ${batch.position} of ${batch.total}`,
    counts: `${batch.completed} completed · ${remaining} ${active ? "queued" : "remaining"}`,
    incomplete: !active && !batch.outcome,
  };
}

export function inactivity(run, now) {
  if (!["starting", "running"].includes(run.status) || run.batch?.outcome)
    return null;
  const elapsed = now - Date.parse(run.updatedAt);
  return elapsed >= 180_000 ? elapsed : null;
}

// Tap timestamps each poll, including polls with no test activity.
export function observeProgress(run, previous) {
  const current = run.tests.find(test => ["running", "interrupted"].includes(test.status));
  const last = run.tests.findLast(test =>
    ["passed", "failed", "skipped"].includes(test.status));
  const activity = {
    current: current?.titlePath.join(" › "),
    last: last?.titlePath.join(" › "),
  };
  if (run.source === "interactive" && previous && previous.id === run.id &&
      run.status === previous.status && run.activeSpec === previous.activeSpec &&
      run.tests.length === previous.tests.length &&
      run.tests.every((test, i) => test.id === previous.tests[i].id &&
        test.status === previous.tests[i].status && test.retry === previous.tests[i].retry) &&
      run.passed === previous.passed && run.failed === previous.failed) {
    run.updatedAt = previous.updatedAt;
  }
  run.activity = activity;
}

export function remainingTime(run, now) {
  if (!run.batch || run.status !== "running" || run.batch.outcome || inactivity(run, now))
    return null;
  if (!run.estimate) return "Estimate unavailable";
  const elapsed = Math.max(0, now - Date.parse(run.startedAt));
  const current = run.estimate.current - elapsed;
  if (!(current > 0)) return "Estimate unavailable";
  const minutes = Math.ceil((current + run.estimate.remaining) / 60000);
  return minutes === 1 ? "About a minute left" : `About ${minutes} min left`;
}
