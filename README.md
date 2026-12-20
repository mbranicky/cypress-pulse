# Cypress Pulse

<img src="assets/icon.png" width="64" height="64" alt="Cypress Pulse Signal icon">

Current version: **1.5.1** · [Release notes](RELEASE_NOTES.md) · [Release procedure](RELEASING.md)

Watch Cypress tests from Paseo’s Explorer panel while your agent works. Follow live spec progress, browse tests grouped by their spec file, inspect source, and browse screenshots and spec videos without leaving the workspace. A composer pill above the prompt keeps the run visible when the panel is closed.

**1.5.1** supports Paseo **0.21.x and 0.22.x**, fixes blank full-file previews on iPhone and hides empty filter badges. See [release notes](RELEASE_NOTES.md#151).

The npm package name is **`paseo-cypress-pulse`**. Paseo’s plugin ID, the helper command, and the agent skill remain `cypress-pulse`; the GitHub repository remains `mbranicky/cypress-pulse`.

Standalone plugin, inspired by [Playwright Pulse](https://github.com/stevecastaneda/paseo-plugins/tree/main/playwright-pulse#readme). Your tested projects keep their existing sources, configuration, and dependencies.

<p>
  <img src="assets/running.png" width="360" alt="Cypress Pulse showing completed tests, a failure and a flaky pass while the spec is still running">
  <img src="assets/failure.png" width="360" alt="Completed demo run with a focused failure message and test results">
</p>

These screenshots show an isolated Paseo workspace. One assertion deliberately fails and another passes on retry. The running view replays those Cypress events with sample timings to illustrate the batch estimate. Captures are cropped to the plugin panel or preview dialog.

<details>
<summary>Compare runs</summary>

<img src="assets/comparison.png" width="720" alt="Earlier and current checkout runs with a persistent failure and pending test">

</details>

<details>
<summary>Light theme example</summary>

<img src="assets/light.png" width="400" alt="Cypress Pulse failure details in Paseo’s Light theme">

</details>

<img src="assets/composer-pill.png" width="600" alt="Static Cypress result pill above the agent prompt, alongside the Run and Changes controls">

The composer pill keeps run status visible without a toolbar spinner. Click it to open Cypress Pulse in Explorer.

## Get started

Install version **1.5.1**, for Paseo 0.21 or 0.22:

```sh
paseo plugin install npm:paseo-cypress-pulse@1.5.1
```

Existing npm installations can update with:

```sh
paseo plugin update cypress-pulse --version 1.5.1 --yes
```

For installation from Git, use `paseo plugin install github:mbranicky/cypress-pulse --ref paseo-cypress-pulse-v1.5.1`.

1. Open a project workspace in Paseo, then choose **Open Cypress Pulse** in the Command Center. The panel opens in Explorer.
2. Click **Install skill** in the panel. It adds user-level skill links on the daemon host in `~/.agents/skills`, `~/.claude/skills`, and `~/.codex/skills`.
3. Start a new agent session and ask it to use the **cypress-pulse** skill when running your tests.

For example: “Use Cypress Pulse to run the checkout tests, keeping this project’s usual startup and test settings.”

<img src="assets/skill-setup.png" width="400" alt="Agent setup showing installed skill folders using home-directory shorthand">

The installer runs only when clicked. Existing files or links owned by another installation are skipped. Linked instructions follow plugin updates; if Paseo moves its installed copy, the panel offers **Update skill**. **Agent setup** shows the current status and folders at any time.

## Requirements

| Component            | Supported versions      |
| -------------------- | ----------------------- |
| Paseo app and daemon | `>=0.21.0 <0.23.0`      |
| Project Cypress      | `>=16.0.0 <17.0.0`      |
| Helper Node.js       | `^22.18.0` or `^24.0.0` |

## Using the panel

- **Recent runs** switches between independent executions, including concurrent runs in the workspace.
- The summary shows browser, run mode, elapsed time, completed tests and specs, outcomes, and retries. Spinners in the panel indicate an active run. A non-spinning Cypress pill appears above each agent’s prompt in the workspace, alongside other plugins’ pills; click it to open Cypress Pulse in Explorer.
- The segmented progress bar distinguishes passed, failed, flaky, pending, and skipped tests. A **flaky** test passed after retrying; it is counted once, separately from clean passes in the legend. Batch totals are labeled **known tests** until all specs have loaded because Cypress does not know the contents of unevaluated files.
- Tests are grouped by **spec file**, with outcome and retry counts in each header. Running and failing files appear first and start expanded; completed files start collapsed. Click the chevron, folder path, counts, or card background to expand or collapse a file. Test-detail and screenshot controls keep their own actions.
- Click only the **filename or adjacent arrow** to read its current source, with line numbers and **Copy source**. Full files and individual test snippets use theme-aware syntax highlighting for JavaScript, TypeScript, JSX, TSX and module variants. Previews over 131,072 UTF-16 code units or 2,500 highlighted spans fall back to plain text. On iPhone, long lines wrap beside their original line numbers. Desktop source dialogs are up to 1120 px wide, and shrink to fit smaller screens. This opens a read-only preview inside Paseo rather than a native editor tab.
- Failures appear first inside each file. Expand a test for its message; **Stack trace** and **Copy error** provide more detail. **Failed** shows only failing files and tests, while their headers keep the full file counts. **Flaky** shows only files and tests that passed after a retry. **Skipped / Disabled** shows Cypress skipped and pending tests (including disabled tests). Queued tests in an active interactive run are excluded.
- **Compare runs** shows differences against an earlier run in the same project. The earlier run must share a recorded spec path. Cypress Pulse prefers the original run for reruns, then identical file sets. Use **Change earlier run** to choose another match or **Recent runs** to change the current run. Missing, skipped and ambiguous tests are listed separately. Live comparisons are provisional.
- **Needs attention** groups failed, flaky and interrupted suites in the selected run. Open the first result directly or expand the summary to find a suite.
- Only nonempty categories show badges. **All** always appears without a count. Badges count individual tests across the selected run, including results beyond the 300-detail limit. Search and filters narrow the list while the badges keep showing run totals.
- **Copy failure report** copies failures and run diagnostics for the entire selected run, regardless of search or filters. It limits stack traces and omits common credential patterns. Review free-form test output before sharing it.
- **Search tests and files** matches file paths and full test titles (including suite names), case-insensitively. Search combines with the selected status filter and scans all tests before the 300-detail display limit. Clearing the field restores the selected filter’s results. Run and file counts remain unchanged.
- Expand any test for **Test details** and **Logs**. Details include the test declaration with original line numbers, the spec, status, duration, retries, browser, mode, and available failure diagnostics. **Copy source** copies the snippet; **Open full file** opens the existing full-spec source preview. Source is read-only current file content. The parser matches the full suite/test title and reports unavailable or ambiguous declarations instead of guessing. Interactive **Logs** shows Cypress command history (including `cy.log()` and hook commands), with search, copy, refresh, and retry-attempt navigation. It does not capture arbitrary browser `console.log()` output. Logs are read from the original live session and run; rerunning or closing that session can make them unavailable. Batch runs explain that command logs were not captured.
- **Screenshots** opens a gallery of Cypress-generated images from the matching file section. Use **Previous** and **Next** inside the dialog. The wider viewer preserves the original image and offers **Fit**, **100%**, and **200%** with scrolling. Batch screenshots belong to a spec; the plugin does not guess which test owns an image from its filename.
- **Video** opens the Cypress-generated MP4 for a spec, with playback, seeking and fullscreen controls on desktop/web. Cypress records **one video per spec file**, only in `cypress run` (headed or headless), when recording is enabled. Open mode does not record video. Media controls appear when the run reports the artifacts. Images are limited to 8 MB and videos to 32 MB; native mobile clients show a playback availability message.
- Completed test results update while their spec is still running, in both batch and interactive mode. Interactive runs offer **Spec report** during execution and **Read failure** for completed failures. After the spec finishes, the first five failure messages load automatically. Queued interactive tests are not counted as completed pending tests.

<details>
<summary>Test details and command logs</summary>

<img src="assets/test-details.png" width="720" alt="Test details with original source line numbers, Copy source, Open full file, and captured outcome metadata">
<img src="assets/logs.png" width="720" alt="Interactive Cypress command log with search, retry-attempt navigation, hook messages and cy.log entries">

</details>

<details>
<summary>Source preview example</summary>

<img src="assets/source-preview.png" width="520" alt="Read-only Cypress spec source preview with line numbers and Copy source">

</details>

<details>
<summary>Failure screenshot viewer</summary>

<img src="assets/screenshot-preview.png" width="720" alt="Original 2560 by 1266 pixel failure screenshot with Fit, 100 percent and 200 percent controls">

</details>

Pending/skipped-only executions are marked **No executed tests**, so they cannot be mistaken for a successful verification.

<details>
<summary>Spec video player</summary>

<img src="assets/video-preview.png" width="720" alt="Cypress spec video in the gallery with playback and seeking controls">

</details>

## Capture settings

Open **Settings** in the panel, or **Settings → Plugins → Cypress Pulse → Capture settings**. Defaults are shared by clients of this daemon host and survive plugin updates:

- **Capture failures:** use the project's setting, enable, or disable automatic run-mode failure screenshots.
- **Screenshot resolution:** standard or optional 2× capture for Chrome, Chromium and Edge. This changes device pixel ratio; `--screenshot-scale 1` or `2` overrides it per run.
- **Record spec videos:** use the project's setting, enable, or disable recording.
- **Video compression:** use the project's setting, uncompressed, or balanced CRF 32 to reduce file size.

<img src="assets/settings.png" width="720" alt="Cypress Pulse capture settings for failure screenshots, resolution, video recording and compression">

Settings apply to future **Pulse helper batch runs**, including headed runs. Active runs and `cypress open` are unaffected. Defaults initially preserve project settings and use standard resolution. Existing environment overrides and explicit Cypress `--config` options take precedence over saved capture defaults. Project sources/configuration are never edited. Project setup hooks can still customize the resolved configuration.

See [Cypress's screenshot and video guide](https://docs.cypress.io/app/guides/screenshots-and-videos) for capture behavior.

## Running tests yourself

The plugin installs a dependency-free helper at `~/.local/share/cypress-pulse/cli.mjs`. To track separate sequential invocations as one batch, run these commands from the Cypress project root.

```sh
pulse="$HOME/.local/share/cypress-pulse/cli.mjs"
batch=$(node "$pulse" plan --project . -- cypress/e2e/cart.cy.ts cypress/e2e/payment.cy.ts)
node "$pulse" run --project . --batch "$batch" --suite 1 -- --browser chrome
node "$pulse" run --project . --batch "$batch" --suite 2 -- --browser chrome
```

Pass the selected files in order as unique literal paths, without globs or comma lists. Suite numbers start at 1. Wait for each command to finish before launching another. Reuse the same ID and position to retry a suite. A completed retry replaces that suite’s previous outcome. Failed assertions count as completed, while unfinished suites remain outstanding. Each run keeps its own progress snapshot. Plans and results stay in the helper’s state directory. Interactive Tap sessions and parallel launches do not share this progress.

During sequential execution, the dashboard estimates remaining time using median durations from retained, completed planned runs of each outstanding file in the same project, browser, Cypress version, testing type and mode. Estimates include time spent on retries. Missing samples or an overrun make the estimate unavailable. Pauses between launches are excluded.

After three minutes without new test activity, the dashboard flags a possible stall. Long tests can trigger this advisory. It clears when progress resumes and never stops or restarts Cypress. A disconnected Tap session shows its last observed results separately.

Check a project:

```sh
node ~/.local/share/cypress-pulse/cli.mjs doctor --project /absolute/path/to/project
```

Launch a monitored batch run:

```sh
node ~/.local/share/cypress-pulse/cli.mjs run --project /absolute/path/to/project -- --spec cypress/e2e/checkout.cy.ts --browser chrome
```

Add `--headed` after `--` for a visible batch browser. This still uses Cypress run-mode behavior and retries. For interactive UI mode, use `cypress open` as described below. Arguments after `--` are Cypress run options. Keep the project’s usual application startup, environment, and test selection. Use helper `--config-file` for an alternative configuration. Reporter overrides are preserved; explicit reporter options must be a JSON object.

For higher-resolution failure captures, opt in for an individual batch run:

```sh
node ~/.local/share/cypress-pulse/cli.mjs run --project /absolute/path/to/project --screenshot-scale 2 -- --spec cypress/e2e/checkout.cy.ts --browser chrome
```

This asks Chrome, Chromium, or Edge to use a 2× device pixel ratio. The configured Cypress viewport stays unchanged, but pixel ratio can affect visual assertions. Standard resolution is the initial default; a saved 2× setting also enables scaling. Electron and Firefox are not supported by this option. It cannot change images already captured by an interactive session. A headless Chrome verification produced 2560 × 1266 pixels instead of 1280 × 633. See [Cypress’s browser-launch documentation](https://docs.cypress.io/api/node-events/browser-launch-api#Set-screen-size-when-running-headless).

The helper imports the project’s existing configuration through a temporary wrapper outside the repository, composes its hooks, and delegates to its reporter. Before loading any project code, it restores the original configuration directory as the config process working directory, matching a native Cypress invocation. This preserves relative file reads and named webpack loader resolution, including when the config lives below the project root. It never edits project configuration or dependency manifests. Tests generate artifacts according to resolved Cypress configuration, including capture defaults and explicit invocation overrides.

For interactive tests, start **cypress open** normally and choose a Chromium-family browser. The plugin observes the session through the project’s own **cypress tap** CLI; no support-file instrumentation is needed. At a monorepo root, discovery needs a reachable Cypress installation or a previously observed batch run identifying the Cypress project.

## Limits and local data

An already running, uninstrumented batch invocation cannot be attached. Interactive monitoring currently supports Chromium-family browsers. Use **Rerun failed suites** to preview and confirm a new helper run for failed spec files. Standard end-to-end helper runs support browser, headed mode, project config and capture settings. Custom CLI options, changed capture settings, external configuration, Cypress environment overrides and older runs may require manual reproduction. The helper uses current project files and the daemon environment. Interactive sessions remain read-only.

The panel lists 30 recent runs and up to 300 test details for the selected run, with failures and running tests first. Run and file counts cover the full execution, including tests outside the detail limit. Source previews read only specs identified by the run, inside the workspace, with a 1 MiB limit; long lines can be scrolled horizontally. Screenshot previews accept PNG/JPEG files up to 8 MiB; video previews accept MP4 files up to 32 MiB. Telemetry reads have a 32 MiB limit; exceeding it produces a notice. Interactive reports are checked against the session and run identity before and after reading.

Run data is stored on the daemon host in `~/.local/state/cypress-pulse` and sent through Paseo to connected clients when viewed. Agent-invoked helper output can also enter the agent conversation and reach its configured provider. `CYPRESS_PULSE_STATE_DIR` or helper `--state-dir` can override it; the daemon and helper must use the same location. It includes saved capture defaults, test titles, failure text, and artifact paths, without copying project configuration or environment variables. The helper’s `show --run-id ID` command returns normalized JSON for agents. No Cypress Cloud account is required. History is not automatically deleted; display limits do not limit disk retention. Runs whose original project or worktree has been removed are quietly omitted from the panel; their saved journals remain on disk. Workspace aliases are resolved before filtering, and symlink paths escaping the workspace are excluded. Incomplete snapshots during run creation or cleanup are skipped, while corrupt records, inconsistent run identities and unexpected filesystem failures produce notices. A missing selected workspace remains an error. Direct `show --run-id ID` access to a saved run whose project is unavailable reports that the project no longer exists. See [data retention and removal](RELEASING.md#data-retention-and-removal) for cleanup guidance.

## Publishing from GitHub

Maintainers can use **Actions → Publish to npm → Run workflow** on `main` to select
a published GitHub Release version. The default `dry-run` mode verifies the release
and previews npm publication; `publish` publishes its exact attached package using
npm trusted publishing. `verify` checks an already accepted publication without
publishing again. This workflow does not run on pushes, PRs, tags or release events.

One-time setup is required on GitHub and npmjs.com. See the
[manual publishing setup and instructions](RELEASING.md#manual-github-actions-publication).

## Development and verification

[GitHub Actions](https://github.com/mbranicky/cypress-pulse/actions/workflows/tests.yml) runs typechecking, unit tests, and Cypress integration tests for pull requests targeting `main` and every push to `main`, using Ubuntu with Node 22.18.0 and 24.x. PR tests run when a pull request is opened, reopened, or updated with new commits. Marking a draft ready for review does not rerun unchanged code. Both Node jobs typecheck the client, server and shared code against Paseo 0.21.0 through 0.21.6 and 0.22.0 through 0.22.1. The locked development SDK is 0.21.0, matching the supported minimum. Run `npm run typecheck:paseo-021` and `npm run typecheck:paseo-022` locally for the isolated checks. CI pins Chrome for Testing 156.0.8078.80 for Chromium integrations because Cypress 16.1.1 fails before tests start with Chrome 158. The test workflow also supports manual runs and tests the npm publication gates. It audits production dependencies and verifies a clean production-only npm package, including Git dependency preparation and real Cypress runs through the packaged helper.

```sh
npm ci
npm run check
npm exec --yes --package=npm@11.5.1 -- npm run test:publishing
npm run test:package -- --integration
paseo plugin install /absolute/path/to/cypress-pulse
```

The integration suite requires installed Chrome for live-progress and screenshot-resolution verification. Publication tools and their tests require Python 3's standard library, Git and npm 11.5.1+; the command above selects that CLI without replacing your installed npm. Older npm can run lifecycle scripts during a packaging dry run despite `--ignore-scripts`, so the publishing verifier rejects it. These tests do not publish packages, and the plugin helper's Node requirements are unchanged.

After changes, typecheck and run `paseo plugin reload cypress-pulse`.

Unit tests cover reporting, retries, empty runs, interruption, runtime gates, session targeting, report freshness, skill installation with ownership protection, file grouping, and source-preview boundaries. Integration tests run real Cypress against isolated CommonJS, ESM, and TypeScript configurations, checking asynchronous hooks, tasks, reporter preservation, and unchanged source checksums. The live regression observes passed, failed, and flaky outcomes before spec completion, then checks that optional 2× capture doubles failure PNG dimensions. Additional regression tests compare native and monitored runs with `@cypress/webpack-preprocessor`, named `ts-loader`, TypeScript support files, and aliases. They cover both a root CommonJS config and a nested ESM TypeScript config, including relative reads during config import, tasks, and later hooks.

Release verification includes SDK checks for every supported Paseo line, 68 regression tests, seven real Cypress integrations, clean production-package installation and isolated Paseo runtime checks. The [release verification report](https://github.com/mbranicky/cypress-pulse/blob/main/RELEASE_READINESS.md) records evidence for each version, artifact checksums and distribution steps. Ubuntu CI covers both supported Node lines; macOS desktop checks exercise Paseo integration.


Previously verified with Paseo 0.11.2 on macOS, Cypress 16.1.1, and Cypress 16.0.0 for the minimum-version batch path. Live interactive Electron sessions, reruns, failure messages, batch screenshot previews, one-click skill installation, grouped file sections, source previews, narrow Explorer layouts, and Ghostty/Light themes were checked in the desktop app. Compatibility checks used Node 22.18.0 and 24.16.0. The webpack regression cases also passed on Cypress 16.0.0 with Node 22.18.0 in headed Chrome. Chrome open-mode partial results were also verified on Cypress 16.0.0 with Node 22.18.0. Live partial results, live failure reports, spinners, card interactions, wide source dialogs, original-pixel image zoom, and a 320 px Explorer panel were verified in Paseo for 0.4.0.

Ubuntu batch integration tests pass in CI on both supported Node lines. Full-file source previews have been checked on iPhone. Broader mobile support, Windows and Linux desktop remain unverified. Component tests are outside the current compatibility matrix. Supported ranges are enforced; unusual project plugins and configurations may need further compatibility testing.

Webpack, its Cypress preprocessor, and ts-loader are pinned development-only regression dependencies. They are not installed in monitored projects or required by the helper.

Collectors, installer, and launch helper use Node’s standard library. The client uses Paseo’s host-provided modules. Cypress is a development-only dependency; monitored projects use their existing installation.

[MIT license](LICENSE).

Version 0.5.0’s Flaky filter, screenshot gallery navigation, generated spec-video playback and host capture settings were verified in the local Paseo desktop app. See [release notes](RELEASE_NOTES.md) for the version history.

Test source extraction uses the pinned TypeScript parser as a plugin runtime dependency. It parses declarations without importing or executing test code. The batch helper remains dependency-free; monitored projects need no added packages.

The npm release artifact is prepared with `npm run pack:release`. Git installations run locked production dependency preparation; npm artifacts omit that redundant step. See the [release procedure](RELEASING.md) before versioning or publishing.

Artifact checks, verification scope and distribution follow-up are recorded in the [release verification report](https://github.com/mbranicky/cypress-pulse/blob/main/RELEASE_READINESS.md).
