# Release notes

Version history from the repository's implementation commits. These entries describe plugin versions; they do not imply npm publication.

## 1.5.1

- Supports Paseo 0.21.x and 0.22.x, including 0.22.1. On Paseo 0.20.x, keep Cypress Pulse 1.5.0 until you upgrade the app and daemon.
- Fixes long specs showing only line numbers on iPhone. Source lines wrap beside their numbers.
- Shows filter badges only for categories with results. All stays unnumbered.

## 1.5.0

- Read highlighted JavaScript, TypeScript, JSX and TSX in full specs and individual test snippets, with original line numbers and copy controls.
- Track selected suites across sequential runs, see estimated time remaining when history is available, and spot stalled runs.
- Use filter counts and Needs attention to find failures and flaky tests, then copy a consolidated report.
- Compare matching specs side by side or rerun failed suites with their original options. Reruns link back to the original results.
- The four run actions now share one row, with icons and tooltips in narrow panels. The compact toolbar and progress counters leave more space for test results. Paseo 0.20.x and 0.21.x remain supported.

## 1.4.6

Cypress Pulse now supports Paseo 0.20.x and 0.21.x, including 0.21.2. Users on Paseo 0.19.x should stay on Cypress Pulse 1.4.5 until they upgrade Paseo.

## 1.4.5

- Support only Paseo 0.19.x and 0.20.x (`>=0.19.0 <0.21.0`); Paseo 0.18 is no longer supported.
- Align the development SDK with 0.19.0 and run CI compatibility checks for 0.19.0, 0.20.0, 0.20.1 and 0.20.2. Published 1.4.4 and its compatibility record are unchanged.

## 1.4.4

- Support only Paseo 0.18.x and 0.19.x (`>=0.18.0 <0.20.0`); older lines are no longer supported.
- Align the development SDK with 0.18.0 and retain CI compatibility checks only for 0.18.0, 0.18.1 and 0.19.0.
- Adopt a rolling two-release-line support policy. Published 1.4.3 and its historical compatibility record are unchanged.

## 1.4.3

- Support Paseo app and daemon 0.19 with the range `>=0.11.2 <0.20.0`, retaining all previously supported versions.
- Add the exact 0.19.0 SDK check to both required Node CI jobs, retaining the minimum and previous SDK checks.
- Verify desktop and daemon 0.19.0 with batch and interactive results, retries, logs, source previews, media, settings and reload. Runtime behavior and dependency versions are unchanged.

## 1.4.2

- Pin CI Chrome for Testing to 156.0.8078.80 to retain Chromium screenshot-scale coverage while Cypress 16.1.1 is incompatible with runner Chrome 158.

- Support Paseo app and daemon 0.18 with the range `>=0.11.2 <0.19.0`, retaining all previously supported versions.
- Add exact 0.18.0 and 0.18.1 SDK checks to both required Node CI jobs, retaining the minimum and previous SDK checks.
- Verify desktop and daemon 0.18.1 with batch and interactive results, retries, logs, source previews, media, settings and reload. No runtime API or dependency changes are needed.

## 1.4.1

- Support Paseo app and daemon 0.17 with the range `>=0.11.2 <0.18.0`, retaining all previously supported versions.
- Add exact 0.17.0 and 0.17.1 SDK checks to both required Node CI jobs, retaining the minimum and previous SDK checks.
- Allow the live screenshot integration test to use `CYPRESS_PULSE_TEST_BROWSER`, matching the webpack integration tests; CI still defaults to Chrome.
- Update compatibility and release documentation. Plugin runtime behavior, dashboard, icon and dependency versions are unchanged.

## 1.4.0

- Support Paseo app and daemon 0.16 with the range `>=0.11.2 <0.17.0`, retaining all previously supported versions.
- Add an isolated exact 0.16.0 SDK check to both required Node CI jobs while retaining the locked minimum and previous SDK checks.
- Update compatibility, usage and release documentation. Dashboard, composer pill, icon, Cypress collection and dependency versions are unchanged.
- Prepare the explicitly requested minor release from 1.3.2 to 1.4.0; verification uses a separate Paseo 0.16 installation and daemon.

## 1.3.2

- Support Paseo app and daemon 0.15 with the range `>=0.11.2 <0.16.0`, retaining all previously supported versions.
- Add isolated exact 0.15.0 SDK checks to both required CI Node jobs while retaining the locked minimum and previous SDK checks.
- Update compatibility, installation and release documentation. Dashboard, composer pill, icon, Cypress collection and dependency versions are unchanged.

## 1.3.1

- Move the run indicator from the workspace toolbar to a composer pill above each agent’s prompt, with a static status icon instead of a spinner.
- Keep count updates in place alongside other plugins’ pills; clicking the pill opens Cypress Pulse in Explorer. Clean up registrations when agents move, disappear or the plugin unloads.
- Add the approved mint Signal directory icon as a 512×512 PNG, with its SVG master included in the package.
- Add composer-pill lifecycle coverage and package checks for icon assets, and update documentation and screenshots for the release. Paseo, Cypress and Node support ranges are unchanged.

## 1.3.0

- Support Paseo app and daemon 0.14, with the supported range now `>=0.11.2 <0.15.0`.
- Add isolated checks against the exact Paseo 0.14.0 SDK to both CI Node jobs, retaining minimum, 0.12 and 0.13 SDK checks.
- Update installation, compatibility and release documentation for 1.3.0. Dashboard and Cypress collection behavior remain unchanged.

## 1.2.1

Manual npm publishing from GitHub Actions; plugin behavior and supported versions are unchanged.

- Added **Publish to npm**, a manually triggered workflow with `dry-run`, `publish` and `verify` modes, using npm trusted publishing without a stored npm token.
- Required a published GitHub Release, a tag merged into main, both green Node checks for the tagged commit, matching release checksums and package contents identical to tagged source.
- Added duplicate-version and `latest` downgrade protection, post-publication integrity checks, and tests for publication gates in both CI Node jobs. Publication verification requires npm 11.5.1+ to prevent older npm from executing packaging lifecycle scripts despite the ignore flag.
- Documented the one-time GitHub environment and npm trusted-publisher setup, and synchronized package/helper versions and installation references for 1.2.1.

## 1.2.0

Paseo 0.13 compatibility release.

- Extended the supported Paseo app and daemon range to `>=0.11.2 <0.14.0`; 0.11.2 and 0.12 remain supported.
- Added an exact Paseo 0.13.0 SDK typecheck to both required Node CI jobs, alongside the minimum 0.11.2 and exact 0.12.0 checks.
- Reused the existing workspace panel, header indicator, settings and RPC APIs; no dashboard or Cypress collection changes were needed.
- Updated installation commands, package/helper versions and compatibility documentation together before tagging or publication. Package checks now require the README, overview and bundled skill to match the manifest’s Paseo range.

## 1.1.1

Documentation hotfix; plugin behavior and supported versions are unchanged from 1.1.0.

- Updated the bundled README, overview, installation commands and version references for 1.1.1, including Paseo 0.12 support and saved-history improvements.
- Corrected the release procedure so all documentation is finalized and verified before tagging and publication; later corrections require a new version.
- Added package verification for matching package, helper, shrinkwrap, README, overview and release-note versions, including installation/update commands and the Git release reference.

## 1.1.0

Published on **2026-10-19** as [paseo-cypress-pulse@1.1.0](https://www.npmjs.com/package/paseo-cypress-pulse/v/1.1.0). [GitHub Release and assets](https://github.com/mbranicky/cypress-pulse/releases/tag/paseo-cypress-pulse-v1.1.0). Includes the previously prepared, unpublished 1.0.1 changes.

- Support Paseo app and daemon `>=0.11.2 <0.13.0`, including Paseo 0.12.0; retain minimum-SDK checks and add a separate 0.12 SDK typecheck in both CI Node jobs.
- Run CI when PRs are opened, updated or reopened, and after main-branch pushes. Marking a draft ready for review no longer reruns unchanged code.
- Keep observing live Cypress results through slower browser startup, with bounded process timeouts and useful failure diagnostics in the integration suite.
- Omit saved batch runs whose project or worktree no longer exists, preserving their on-disk journals and existing retention behavior.
- Resolve workspace and historical project paths before filtering, supporting workspace aliases and excluding symlink escapes.
- Skip snapshots missing during creation or cleanup, while surfacing corrupt manifests, mismatched run identities and unexpected filesystem errors as panel notices.
- Return a useful error when the helper is asked directly for a run whose project is unavailable; keep a missing selected workspace an explicit failure.

## 1.0.0

First stable release. npm package: `paseo-cypress-pulse`. The Paseo plugin ID, helper command and skill remain `cypress-pulse`.

- Follow Cypress end-to-end runs in Paseo’s Explorer panel and workspace header, with live passed, failed, flaky, pending and skipped outcomes grouped by spec file.
- Filter and search tests, inspect failure details and original-line source snippets, and browse full spec source, screenshots and spec videos.
- Inspect interactive Cypress command logs, hook messages and retry attempts through the original live session.
- Install the agent skill with one click and configure host capture defaults without editing tested project sources or configuration.
- Preserve existing project hooks, reporters and webpack loader resolution through the standalone monitored batch helper.
- Ship locked production dependencies and verify clean package installations, interruptions, stale reports, source/media boundaries and real Cypress runs in CI on both supported Node lines.

Supported scope: macOS desktop, Paseo app/daemon `>=0.11.2 <0.12.0`, Cypress `>=16.0.0 <17.0.0` end-to-end tests, and helper Node `^22.18.0 || ^24.0.0`. Ubuntu CI covers batch operation; Windows, Linux desktop, mobile clients and component testing remain unverified. Interactive logs require the original Chromium-family session; batch command logs, arbitrary browser-console capture, and stop/rerun controls are outside this release.

## 0.5.1

- Added main-branch CI and release package verification, locked production dependency preparation for Git installations, a publishable npm shrinkwrap, and a documented release procedure.
- Fixed helper startup through symlinked paths, production-only Paseo compilation, and malformed telemetry hiding otherwise valid runs.

- Refreshed every documentation screenshot for the current search controls and button icons; added test-source details and interactive command-log examples.

- Added a FileCode icon and a test-source section to Test details, with original line numbers, Copy source, and Open full file. Declaration parsing uses pinned TypeScript and safely reports ambiguous matches.

- Added Test details for all tests and interactive command Logs with search, copy, refresh, hook attribution and retry-attempt selection. Batch log availability and browser-console limitations are stated in the interface.

- Added case-insensitive search across spec paths and full test titles, combined with status filters and applied before the display limit.

- Added **Skipped / Disabled** filtering for Cypress skipped and pending tests, while excluding queued tests in active interactive runs.
- Filter controls move below the heading as one group in narrow panels, keeping all tabs on the same row. Very narrow panels allow horizontal scrolling within that group.

## 0.5.0

- Added a **Flaky** filter for tests that passed after a retry.
- Replaced individual screenshot buttons with a **Screenshots** gallery, with Previous/Next navigation and original-resolution zoom.
- Added **Video** playback for Cypress-generated spec recordings on desktop/web. Cypress records one video per spec in run mode; open mode does not record videos.
- Added host capture settings for automatic failure screenshots, standard/2× resolution, video recording, and compression. Defaults apply to future Pulse helper runs without editing project files; explicit invocation overrides take precedence.
- Refreshed documentation images, including capture settings and the video player. Added this version history.

## 0.4.1

- Balanced suite-card header padding and removed excess space above filenames.
- Aligned filenames, folder paths, and outcome counts with expanded test details.

## 0.4.0

- Show completed test outcomes while a spec is still running, including interactive Tap sessions.
- Distinguish clean passes, flaky passes, failures, pending, and skipped tests in segmented progress; mark incomplete batch totals as known tests.
- Added optional per-run 2× Chromium screenshot capture without changing the configured viewport.
- Added running spinners, wider source/image dialogs, and Fit/100%/200% screenshot zoom.
- Limited source-preview activation to the filename and adjacent arrow; other suite-card clicks expand/collapse.
- Shortened home-directory paths to `~/` in agent setup.

## 0.3.1

- Fixed project compilation failures caused by configuration wrappers running from the Pulse helper directory.
- Restore the original config directory before importing project code, preserving relative reads and named webpack loader resolution.
- Added regression coverage for CommonJS and nested ESM TypeScript configs, webpack preprocessing, and `ts-loader`.

## 0.3.0

- Grouped tests by spec file with per-file outcomes and retry counts.
- Added expandable suite sections, focused failure details, and spec-level screenshot access.
- Added read-only source previews with line numbers and Copy source for known spec files inside the workspace.

## 0.2.0

- Added one-click agent skill installation through the Paseo interface, with ownership checks for existing files and links.
- Added agent setup status and refined the dashboard layout and failure presentation.
- Improved TypeScript compatibility checks and source formatting.

## 0.1.0

- Initial standalone Cypress Pulse plugin for Paseo, with an Explorer dashboard and workspace progress indicator.
- Added an external batch helper that composes existing hooks/reporters and preserves tested project sources and configuration.
- Added interactive monitoring through Cypress Tap, local run history, failure reporting, screenshot previews, and runtime version checks.
