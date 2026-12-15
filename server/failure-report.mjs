import { specKey } from "../shared/specs.mjs";

function clean(value) {
  return String(value)
    .replace(/\x1b\[[0-9;]*m/g, "")
    .replace(/(https?:\/\/)[^/\s]+@/gi, "$1[redacted]@")
    .replace(/(https?:\/\/[^\s?#]+)[?#]\S+/gi, "$1?[redacted]")
    .replace(/^.*(?:authorization|cookie|password|passwd|secret|token|api[_-]?key|private[_-]?key|process\.env|Cypress\.env|bearer\s+|[A-Z_]{3,}=).*$/gim, "[sensitive line omitted]");
}

function excerpt(value, limit) {
  const text = clean(value);
  return text.length > limit ? text.slice(0, limit) + "… [truncated]" : text;
}

export function failureReport(run) {
  const failures = run.tests.filter(test => test.status === "failed");
  const lines = [
    "Cypress Pulse · entire run " + run.id,
    [run.status, run.mode, run.browser, run.cypressVersion && "Cypress " + run.cypressVersion, run.startedAt].filter(Boolean).join(" · "),
    failures.length + " collected test failures",
  ];
  if (!["failed", "passed", "empty"].includes(run.status))
    lines.push("Execution incomplete. Results may change or be missing.");
  if (run.failed > failures.length)
    lines.push("Some failed test details are unavailable.");
  if (run.errors.length || run.status === "error") {
    lines.push("", "Run diagnostics (launch, compilation or collection)");
    for (const error of run.errors.slice(0, 5)) lines.push(excerpt(error, 1000));
    if (!run.errors.length) lines.push("Diagnostic unavailable.");
    if (run.errors.length > 5) lines.push("[diagnostics truncated]");
  }
  for (const test of failures) {
    if (lines.join("\n").length > 28000) {
      lines.push("[remaining failures truncated]");
      break;
    }
    const error = test.error;
    lines.push("", excerpt(test.titlePath.join(" › ") || test.title, 500),
      excerpt(specKey(test.file, run.projectRoot), 500) + " · retries " + test.retry,
      excerpt(error?.message || "Error message unavailable.", 1200));
    const frames = error?.stack?.split("\n").filter(line => /:\d+(:\d+)?\)?\s*$/.test(line)) || [];
    if (frames.length) lines.push(excerpt(frames.slice(0, 5).join("\n"), 1000));
    if (frames.length > 5) lines.push("[stack truncated]");
  }
  return excerpt(lines.join("\n"), 32000);
}
