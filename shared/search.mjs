function category(test, queued) {
  if (test.status === "failed") return "failed";
  if (test.status === "passed" && test.retry > 0) return "flaky";
  if (test.status === "skipped" || (test.status === "pending" && !queued))
    return "skipped";
  return null;
}

/** Match Unit Test Pulse's literal, case-insensitive file and full-title search. */
export function matchesTest(test, search = "", filter = "all", queued = false) {
  return (
    (filter === "all" || category(test, queued) === filter) &&
    (!search ||
      `${test.file} ${test.titlePath.join(" ")}`
        .toLowerCase()
        .includes(search.toLowerCase()))
  );
}

export function resultCounts(tests, queued = false) {
  const counts = { failed: 0, flaky: 0, skipped: 0 };
  for (const test of tests) {
    const key = category(test, queued);
    if (key) counts[key]++;
  }
  return counts;
}
