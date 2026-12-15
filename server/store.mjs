import { readFile, readdir, stat, realpath } from "node:fs/promises";
import { join, relative, isAbsolute, basename } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { stateRoot } from "./environment.mjs";
import { estimateBatch, suiteProgress } from "./batch.mjs";

const MAX_FILE_BYTES = 32 * 1024 * 1024;
const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const strings = (value) => Array.isArray(value) && value.every((item) => typeof item === "string");
const optional = (value, validate) => value === undefined || validate(value);
const count = (value) => Number.isInteger(value) && value >= 0;
function validRecord(record) {
  if (!object(record) || record.v !== 1 || typeof record.kind !== "string" ||
      typeof record.at !== "string" || !Number.isFinite(Date.parse(record.at))) return false;
  const data = record.data ?? {};
  if (!object(data)) return false;
  if (record.kind === "run.begin") return optional(data.specs, strings);
  if (record.kind === "run.end")
    return ["passed", "failed", "pending", "skipped", "totalTests"].every((key) => optional(data[key], count));
  if (record.kind === "reporter.begin") return optional(data.total, count);
  if (record.kind.startsWith("test."))
    return optional(data.file, (value) => typeof value === "string") &&
      optional(data.titlePath, strings) && optional(data.title, (value) => typeof value === "string") &&
      optional(data.retry, count) && optional(data.duration, (value) => Number.isFinite(value) && value >= 0) &&
      (record.kind !== "test.end" || ["passed", "failed", "pending", "skipped"].includes(data.state));
  if (record.kind === "spec.begin" || record.kind === "spec.end") {
    if (typeof data.file !== "string") return false;
    return optional(data.screenshots, strings) && optional(data.video, (value) => value === null || typeof value === "string") &&
      optional(data.tests, (value) => Array.isArray(value) && value.every((test) =>
        object(test) && strings(test.titlePath) && test.titlePath.length > 0 &&
        ["passed", "failed", "pending", "skipped"].includes(test.state) &&
        optional(test.duration, (value) => Number.isFinite(value) && value >= 0) &&
        optional(test.attempts, Array.isArray)));
  }
  return true;
}
export function inside(root, path) {
  const delta = relative(root, path);
  return (
    delta === "" ||
    (!isAbsolute(delta) &&
      delta !== ".." &&
      !delta.startsWith("../") &&
      !delta.startsWith("..\\"))
  );
}
async function json(file, optional = false) {
  try {
    if ((await stat(file)).size > MAX_FILE_BYTES)
      throw new Error("Stored data exceeds the read limit.");
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (optional && error.code === "ENOENT") return null;
    throw error;
  }
}
async function workspacePath(workspace) {
  if (!workspace) return undefined;
  const path = await realpath(workspace);
  if (!(await stat(path)).isDirectory())
    throw Object.assign(new Error("The selected workspace is not a directory."), { code: "ENOTDIR" });
  return path;
}
async function projectDirectory(project) {
  try {
    const path = await realpath(project);
    if (!(await stat(path)).isDirectory())
      throw Object.assign(new Error("Not a directory."), {code:"ENOTDIR"});
    return path;
  } catch (error) {
    if (["ENOENT", "ENOTDIR"].includes(error.code))
      throw Object.assign(new Error("The project for this saved run no longer exists."), {
        code: "RUN_PROJECT_MISSING",
      });
    throw error;
  }
}
export async function processMatches(pid, startedAt) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
  } catch (error) {
    return error.code === "EPERM";
  }
  if (process.platform === "win32") return null;
  try {
    const { stdout } = await promisify(execFile)(
      "ps",
      ["-o", "lstart=", "-p", String(pid)],
      { timeout: 2000 },
    );
    const time = Date.parse(stdout.trim());
    return Number.isFinite(time) ? time <= Date.parse(startedAt) : null;
  } catch {
    return null;
  }
}
function titleKey(file, titlePath) {
  return `${file}\0${JSON.stringify(titlePath)}`;
}
export function reduceRun(manifest, records, exit, alive = true) {
  const run = {
    ...manifest,
    source: "batch",
    status: "starting",
    browser: "",
    totalSpecs: null,
    completedSpecs: 0,
    totalTests: null,
    testTotalComplete: false,
    passed: 0,
    failed: 0,
    pending: 0,
    skipped: 0,
    retries: 0,
    flaky: 0,
    activeSpec: "",
    tests: [],
    artifacts: [],
    errors: [],
    updatedAt: manifest.startedAt,
  };
  const tests = new Map();
  const doneSpecs = new Set();
  const totals = new Map();
  let currentFile = "";
  for (const record of records) {
    const data = record.data || {};
    run.updatedAt = record.at || run.updatedAt;
    if (record.kind === "run.begin") {
      run.status = "running";
      run.browser = data.browser || "";
      run.totalSpecs = data.specs?.length || null;
      run.testingType = data.testingType || "e2e";
    }
    if (record.kind === "spec.begin") {
      currentFile = data.file;
      run.activeSpec = data.file;
      run.status = "running";
    }
    if (record.kind === "reporter.begin")
      totals.set(currentFile, data.total || 0);
    if (record.kind.startsWith("test.")) {
      const file = data.file || currentFile;
      const titlePath = data.titlePath?.length
        ? data.titlePath
        : [data.title || "Unknown test"];
      const key = titleKey(file, titlePath);
      const prior = tests.get(key) || {
        id: key,
        file,
        title: data.title || titlePath.at(-1),
        titlePath,
        status: "running",
        duration: 0,
        retry: 0,
        attachments: [],
      };
      if (record.kind === "test.begin") {
        prior.status = "running";
        prior.startedAt = record.at;
      }
      if (record.kind === "test.retry") {
        prior.status = "running";
        prior.retry = Math.max(prior.retry + 1, (data.retry || 0) + 1);
      }
      if (record.kind === "test.end") {
        prior.status = data.state;
        prior.duration = data.duration || 0;
        prior.retry = Math.max(prior.retry, data.retry || 0);
        prior.error = data.error || undefined;
      }
      tests.set(key, prior);
    }
    if (record.kind === "spec.end") {
      doneSpecs.add(data.file);
      if (run.activeSpec === data.file) run.activeSpec = "";
      const occurrence = new Map();
      for (const [index, test] of (data.tests || []).entries()) {
        const base = titleKey(data.file, test.titlePath);
        const count = occurrence.get(base) || 0;
        occurrence.set(base, count + 1);
        const key = count ? `${base}\0${count}` : base;
        const entry = tests.get(key) || {
          id: key,
          file: data.file,
          titlePath: test.titlePath,
          title: test.titlePath.at(-1),
          attachments: [],
        };
        const attempts = test.attempts || [];
        const last = attempts.at(-1);
        Object.assign(entry, {
          status: test.state,
          duration: test.duration ?? entry.duration ?? 0,
          retry: Math.max(0, attempts.length - 1),
          error: test.error || entry.error || undefined,
          attachments: [],
        });
        tests.set(key, entry);
      }
      if (data.error) run.errors.push(String(data.error));
      run.artifacts.push(
        ...(data.screenshots || []).map((path) => ({
          file: data.file,
          kind: "screenshot",
          path,
        })),
      );
      if (data.video)
        run.artifacts.push({
          file: data.file,
          kind: "video",
          path: data.video,
        });
    }
    if (record.kind === "run.end") {
      run.status =
        data.failed > 0 ? "failed" : data.passed > 0 ? "passed" : "empty";
      run.totalTests = data.totalTests ?? null;
      run.testTotalComplete = true;
      run.endedAt = record.at;
      run.finalCounts = {
        passed: data.passed || 0,
        failed: data.failed || 0,
        pending: data.pending || 0,
        skipped: data.skipped || 0,
      };
    }
  }
  run.tests = [...tests.values()];
  run.completedSpecs = doneSpecs.size;
  if (run.totalTests === null && totals.size) {
    run.totalTests = [...totals.values()].reduce(
      (sum, count) => sum + count,
      0,
    );
    run.testTotalComplete =
      run.totalSpecs !== null && totals.size >= run.totalSpecs;
  }
  for (const test of run.tests) {
    if (["passed", "failed", "pending", "skipped"].includes(test.status))
      run[test.status]++;
    if (test.retry > 0) run.retries++;
    if (test.status === "passed" && test.retry > 0) run.flaky++;
  }
  if (run.finalCounts) Object.assign(run, run.finalCounts);
  delete run.finalCounts;
  if (exit) {
    run.endedAt = exit.endedAt;
    run.exitCode = exit.code;
    if (exit.error) run.errors.push(exit.error);
    if (exit.signal) run.status = "interrupted";
    else if (exit.code !== 0) run.status = run.failed > 0 ? "failed" : "error";
    else if (!run.endedAt || ["starting", "running"].includes(run.status)) {
      run.status = run.tests.length ? "passed" : "empty";
    }
  } else if (alive === false && ["starting", "running"].includes(run.status)) {
    run.status = "interrupted";
    run.endedAt = run.updatedAt;
  }
  if (run.status === "error" && !run.errors.length && !run.tests.length)
    run.errors.push("Cypress exited before reporting tests. Check browser availability, configuration and the launch environment.");
  if (!["starting", "running"].includes(run.status))
    for (const test of run.tests)
      if (test.status === "running") test.status = "interrupted";
  return run;
}
export async function readBatchRun(directory, workspaceDirectory, expectedId = basename(directory)) {
  const workspace = await workspacePath(workspaceDirectory);
  const manifest = await json(join(directory, "manifest.json"));
  if (
    !manifest ||
    manifest.v !== 1 ||
    typeof manifest.id !== "string" ||
    typeof manifest.projectRoot !== "string" ||
    typeof manifest.startedAt !== "string" ||
    !Number.isFinite(Date.parse(manifest.startedAt))
  )
    throw new Error("Invalid saved run manifest.");
  if (manifest.id !== expectedId)
    throw new Error("Stored run identity does not match its history directory.");
  const project = await projectDirectory(manifest.projectRoot);
  if (workspace && !inside(workspace, project))
    throw Object.assign(new Error("This run does not belong to the selected workspace."), {
      code: "RUN_WORKSPACE_MISMATCH",
    });
  const records = [];
  const warnings = [];
  for (const name of (await readdir(directory)).filter((name) =>
    /^events-\d+\.jsonl$/.test(name),
  )) {
    const file = join(directory, name);
    if ((await stat(file)).size > MAX_FILE_BYTES) {
      warnings.push(
        "Telemetry exceeded the current size limit. Live details are incomplete.",
      );
      continue;
    }
    const content = await readFile(file, "utf8");
    // Ignore only the final incomplete append; complete malformed records are reported.
    for (const line of content.split("\n").slice(0, -1)) {
      try {
        const record = JSON.parse(line);
        if (validRecord(record)) records.push(record);
        else warnings.push("An unsupported telemetry record could not be read.");
      } catch {
        warnings.push("A telemetry record could not be read.");
      }
    }
  }
  records.sort(
    (a, b) =>
      a.at.localeCompare(b.at) || a.producer - b.producer || a.seq - b.seq,
  );
  const exit = await json(join(directory, "exit.json"), true);
  const alive = exit
    ? false
    : await processMatches(manifest.ownerPid, manifest.startedAt);
  const run = reduceRun(manifest, records, exit, alive);
  if (manifest.batch) run.batch = suiteProgress(manifest.batch, records);
  run.errors.push(...new Set(warnings));
  return run;
}
export async function listBatchRuns(root = stateRoot(), workspaceDirectory, onNotice = (_notice) => {}) {
  // Resolve the selected workspace before scanning: its absence is not stale history.
  const workspace = await workspacePath(workspaceDirectory);
  const folder = join(root, "runs");
  let entries;
  try {
    entries = await readdir(folder);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  const notice = (id, error) => onNotice(`Could not read run ${id}: ${error.message}`);
  const directories = (await Promise.all(
    entries.filter((name) => /^[a-zA-Z0-9-]+$/.test(name)).map(async (name) => {
      try {
        const info = await stat(join(folder, name));
        return {name, time:info.mtimeMs};
      } catch (error) {
        if (error.code !== "ENOENT") notice(name, error);
        return null;
      }
    }),
  )).filter(Boolean);
  const runs = await Promise.all(
    directories.sort((a, b) => b.time - a.time).slice(0, 100).map(async (entry) => {
      try {
        return await readBatchRun(join(folder, entry.name), workspace);
      } catch (error) {
        // Creation/cleanup can remove snapshots; deleted projects keep their journals.
        if (!["ENOENT", "RUN_PROJECT_MISSING", "RUN_WORKSPACE_MISMATCH"].includes(error.code))
          notice(entry.name, error);
        return null;
      }
    }),
  );
  const history = runs.filter(Boolean).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  for (const run of history) {
    const batch = run.batch;
    if (!batch || run.status !== "running" || batch.outcome || !run.browser ||
        !/^[a-f0-9-]{36}$/.test(batch.id)) continue;
    if (history.some(other => other !== run && other.batch?.id === batch.id &&
        ["running", "starting"].includes(other.status))) continue;
    try {
      const directory = join(root, "batches", batch.id);
      const plan = await json(join(directory, "plan.json"));
      if (plan.project !== run.projectRoot || plan.workspace !== run.workspaceRoot ||
          plan.files[batch.position - 1] !== batch.file) continue;
      const done = new Set((await readdir(directory))
        .filter(name => /^\d+\.(passed|failed)$/.test(name))
        .map(name => Number(name.split(".")[0])));
      const pending = plan.files.filter((file, i) => file === batch.file || !done.has(i + 1));
      run.estimate = estimateBatch(run, pending, history);
    } catch {
      // Missing plan history must not hide a run or suggest a false ETA.
    }
  }
  return history;
}
