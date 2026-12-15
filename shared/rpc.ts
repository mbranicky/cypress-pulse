import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

export const testSchema = z.object({
  id: z.string(),
  file: z.string(),
  title: z.string(),
  titlePath: z.array(z.string()),
  status: z.string(),
  duration: z.number().default(0),
  retry: z.number().default(0),
  startedAt: z.string().optional(),
  error: z
    .object({
      message: z.string().optional(),
      stack: z.string().optional(),
      name: z.string().optional(),
    })
    .passthrough()
    .optional(),
  attachments: z
    .array(
      z.object({
        kind: z.enum(["screenshot", "video"]),
        path: z.string(),
        attempt: z.number().optional(),
      }),
    )
    .default([]),
});
export const specSchema = z.object({
  file: z.string(),
  status: z.string(),
  observed: z.number(),
  passed: z.number(),
  failed: z.number(),
  pending: z.number(),
  skipped: z.number(),
  running: z.number(),
  queued: z.number(),
  retries: z.number(),
  flaky: z.number().default(0),
});
export type PulseSpec = z.infer<typeof specSchema>;
export const runSchema = z.object({
  id: z.string(),
  source: z.enum(["batch", "interactive"]),
  projectRoot: z.string(),
  configFile: z.string().optional(),
  rerunOf: z.string().optional(),
  replay: z.object({
    browser: z.enum(["electron", "chrome", "chromium", "edge", "firefox"]),
    scale: z.union([z.literal(1), z.literal(2)]).nullable(),
    video: z.enum(["true", "false", "project"]),
    videoCompression: z.enum(["false", "32", "project"]),
    screenshotOnRunFailure: z.enum(["true", "false", "project"]),
  }).optional(),
  workspaceRoot: z.string(),
  status: z.string(),
  mode: z.string(),
  startedAt: z.string().nullable(),
  updatedAt: z.string(),
  disconnectedAt: z.number().optional(),
  activity: z.object({
    current: z.string().optional(),
    last: z.string().optional(),
  }).optional(),
  endedAt: z.string().optional(),
  browser: z.string(),
  cypressVersion: z.string().optional(),
  testingType: z.string().optional(),
  activeSpec: z.string(),
  comparisonFiles: z.array(z.string()).optional(),
  totalSpecs: z.number().nullable(),
  estimate: z.object({ current: z.number(), remaining: z.number() }).optional(),
  batch: z.object({
    id: z.string(),
    file: z.string(),
    position: z.number(),
    total: z.number(),
    completed: z.number(),
    failed: z.number(),
    previous: z.enum(["passed", "failed"]).optional(),
    outcome: z.enum(["passed", "failed"]).optional(),
  }).optional(),
  completedSpecs: z.number(),
  totalTests: z.number().nullable(),
  testTotalComplete: z.boolean().default(false),
  passed: z.number(),
  failed: z.number(),
  pending: z.number(),
  skipped: z.number(),
  retries: z.number(),
  flaky: z.number().default(0),
  sessionPid: z.number().optional(),
  tests: z.array(testSchema),
  specs: z.array(specSchema).default([]),
  errors: z.array(z.string()),
  truncated: z.boolean().optional(),
  attention: z.array(z.object({
    file: z.string(),
    failed: z.number(),
    flaky: z.number(),
    interrupted: z.boolean(),
    first: testSchema.pick({ id: true, title: true, retry: true, status: true }).optional(),
  })).optional(),
  resultCounts: z.object({
    failed: z.number(),
    flaky: z.number(),
    skipped: z.number(),
  }).optional(),
  artifacts: z
    .array(
      z.object({
        file: z.string(),
        kind: z.enum(["screenshot", "video"]),
        path: z.string(),
      }),
    )
    .default([]),
});
export type PulseRun = z.infer<typeof runSchema>;
export type PulseTest = z.infer<typeof testSchema>;
const workspace = z.object({ workspaceId: z.string().min(1) });
const comparisonLink = testSchema.pick({ status: true, id: true, retry: true, title: true });
export const comparison = defineRpc({
  name: "runs.compare",
  input: workspace.extend({ runId: z.string(), baselineId: z.string() }),
  output: z.object({
    rows: z.array(z.object({
      label: z.string(), file: z.string(), title: z.string(),
      current: comparisonLink.optional(), baseline: comparisonLink.optional(),
    })),
    provisional: z.boolean(),
    scope: z.string(),
  }),
});
export const rerunFailures = defineRpc({
  name: "failures.rerun",
  input: workspace.extend({ runId: z.string(), confirm: z.string().optional() }),
  output: z.object({ preview: z.string(), launched: z.boolean(), runId: z.string().optional() }),
});
export const failureReport = defineRpc({
  name: "failures.read",
  input: workspace.extend({ runId: z.string().min(1) }),
  output: z.object({ text: z.string() }),
});
export const dashboard = defineRpc({
  name: "dashboard.read",
  input: workspace.extend({
    runId: z.string().optional(),
    search: z.string().max(500).default(""),
    filter: z.enum(["all", "failed", "flaky", "skipped"]).default("all"),
  }),
  output: z.object({
    runs: z.array(runSchema),
    selectedId: z.string().nullable(),
    notices: z.array(z.string()),
    helper: z.string().nullable(),
  }),
});
export const briefs = defineRpc({
  name: "dashboard.briefs",
  input: z.object({ workspaceIds: z.array(z.string()).max(200) }),
  output: z.object({
    workspaces: z.record(
      z.string(),
      z.object({
        status: z.string(),
        running: z.number(),
        failed: z.number(),
        passed: z.number(),
        completed: z.number(),
        total: z.number().nullable(),
        label: z.string(),
      }),
    ),
  }),
});
export const interactiveReport = defineRpc({
  name: "interactive.report",
  input: workspace.extend({
    runId: z.string().min(1),
    testId: z.string().optional(),
  }),
  output: z.object({ text: z.string() }),
});
export const screenshot = defineRpc({
  name: "attachment.preview",
  input: workspace.extend({
    runId: z.string(),
    testId: z.string(),
    index: z.number().int().min(0),
  }),
  output: z.object({ dataUri: z.string() }),
});

const skillState = z.enum(["missing", "current", "outdated", "foreign"]);
const skillResult = z.object({
  state: skillState,
  targets: z.array(z.object({ path: z.string(), state: skillState })),
});
export const skillStatus = defineRpc({
  name: "skill.status",
  input: z.object({}),
  output: skillResult,
});
export const installSkill = defineRpc({
  name: "skill.install",
  input: z.object({}),
  output: skillResult,
});

const preview = z.object({
  file: z.string(),
  text: z.string().max(1024 * 1024),
  spans: z.array(z.tuple([
    z.number().int().nonnegative(), z.number().int().positive(),
    z.enum(["keyword", "type", "call", "cypress", "string", "number", "comment"]),
  ])).max(2500).optional(),
});
export type Preview = z.infer<typeof preview>;

export const specSource = defineRpc({
  name: "spec.source",
  input: workspace.extend({
    runId: z.string().min(1),
    file: z.string().min(1).max(4096),
  }),
  output: preview,
});

export const testInspection = defineRpc({
  name: "test.inspect",
  input: workspace.extend({
    runId: z.string().min(1),
    testId: z.string().min(1),
    view: z.enum(["details", "logs"]),
    attempt: z.number().int().min(1).max(1000).optional(),
  }),
  output: z.object({
    source: preview
      .extend({
        startLine: z.number().int().positive(),
        endLine: z.number().int().positive(),
      })
      .optional(),
    sourceFile: z.string().optional(),
    sourceNotice: z.string().optional(),
    text: z.string().max(100_000),
    notice: z.string().optional(),
  }),
});
