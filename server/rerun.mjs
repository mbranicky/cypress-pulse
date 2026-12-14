import { spawn } from "node:child_process";
import { once } from "node:events";
import { relative, resolve } from "node:path";
import { canonical, resolveConfig, resolveCypress, stateRoot } from "./environment.mjs";
import { readPreferences } from "./preferences.mjs";
import { inside } from "./store.mjs";

export function failedFiles(run) {
  return [...new Set(run.tests.filter(t => t.status === "failed").map(t =>
    relative(run.projectRoot, canonical(resolve(run.projectRoot, t.file)))))];
}

const launching = new Set();

export async function replay(run, helper, confirm) {
  if (!run || run.source !== "batch")
    throw new Error("Reruns require a retained helper run. Interactive sessions use Cypress Tap.");
  if (!run.replay || !run.configFile)
    throw new Error("Original options unavailable. Older runs, custom reporters, CLI overrides and environment overrides require a manual rerun.");
  if (!helper || run.status !== "failed" || run.testingType !== "e2e")
    throw new Error("Wait for a completed failed end-to-end run and an available helper.");
  const { projectRoot: project, replay: options } = run;
  const config = resolveConfig(project, run.configFile);
  if (!inside(project, config) || resolveCypress(project).version !== run.cypressVersion)
    throw new Error("The project configuration location or Cypress version is incompatible.");
  const preferences = readPreferences(stateRoot());
  for (const key of ["video", "videoCompression", "screenshotOnRunFailure"])
    if ((preferences[key] || "project") !== options[key])
      throw new Error("Capture settings have changed. Restore the original settings before rerunning.");
  if (options.scale === null && preferences.screenshotScale === "2")
    throw new Error("Restore standard screenshot scaling before rerunning.");
  const files = failedFiles(run);
  if (!files.length || files.some(file => !inside(project, resolve(project, file)) ||
      /[,*?[\]{}()!]/.test(file) || file.startsWith("-")))
    throw new Error("No safe, unambiguous failed spec selection is available.");
  const preview = [
    project, config, "Cypress " + run.cypressVersion + " · " + options.browser + " · " + run.mode,
    "Video " + options.video + " · compression " + options.videoCompression,
    "Failure screenshots " + options.screenshotOnRunFailure + " · scale " + (options.scale ?? "default"),
    "Uses the current project files and host environment.",
    "", ...files,
  ].join("\n");
  if (confirm === undefined) return { preview, launched: false };
  if (confirm !== preview) throw new Error("The selection changed. Review it again.");
  if (launching.has(run.id)) throw new Error("This rerun is already active.");
  launching.add(run.id);
  try {
    // Paseo Desktop runs the plugin inside Electron. Cypress must start
    // its own browser without inheriting Electron's Node-only mode.
    const env = { ...process.env };
    delete env.ELECTRON_RUN_AS_NODE;
    const child = spawn("node", [helper, "run", "--project", project,
      "--config-file", config, "--rerun-of", run.id, ...(options.scale ? ["--screenshot-scale", String(options.scale)] : []),
      "--", "--browser", options.browser, run.mode === "headed" ? "--headed" : "--headless",
      "--spec", files.join(",")], { cwd: project, env, stdio: ["ignore", "ignore", "pipe"] });
    child.once("close", () => launching.delete(run.id));
    await once(child, "spawn");
    const runId = await new Promise((accept, reject) => {
      let output = "";
      child.stderr.on("data", chunk => {
        output = (output + chunk).slice(-1024);
        const match = output.match(/Cypress Pulse run ([a-f0-9-]{36})/);
        if (match) accept(match[1]);
      });
      child.once("close", () => reject(new Error("Cypress helper failed before starting. Check the project and configuration.")));
    });
    return { preview, launched: true, runId };
  } catch (error) {
    launching.delete(run.id);
    throw error;
  }
}
