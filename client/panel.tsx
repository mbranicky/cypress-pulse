import { useEffect, useState } from "react";
import { View, Text, Pressable } from "react-native";
import {
  ScrollView,
  Icon,
  copyText,
  useToast,
  TextInput,
} from "@getpaseo/plugin/client/react-native";
import {
  useRpc,
  type PluginWorkspacePanelProps,
} from "@getpaseo/plugin/client";
import { useQuery } from "@tanstack/react-query";
import type { PulseTest } from "../shared/rpc";
import { TestInspection } from "./test-inspection";
import { rerunFailures, comparison, dashboard, failureReport, interactiveReport, specSource } from "../shared/rpc";
import { Action, Divider, basename, live, tone, StatusIcon } from "./ui";
import { AgentSetup } from "./setup";
import { RunSummary } from "./run-summary";
import { SpecGroup } from "./spec-group";
import { DetailModal } from "./detail-modal";
import { MediaGallery } from "./media-gallery";
import { SourcePreview } from "./source-preview";
import { specKey } from "../shared/specs.mjs";

export function PulsePanel({
  theme,
  host,
  workspaceId,
  layout,
  onSettings,
}: PluginWorkspacePanelProps & { onSettings(): void }) {
  const colors = theme.colors;
  const read = useRpc(dashboard);
  const rerun = useRpc(rerunFailures);
  const readFailures = useRpc(failureReport);
  const toast = useToast();
  const report = useRpc(interactiveReport);
  const readSource = useRpc(specSource);
  const [selected, setSelected] = useState<string>();
  const [filter, setFilter] = useState<"all" | "failed" | "flaky" | "skipped">(
    "all",
  );
  const [search, setSearch] = useState("");
  const [attentionRun, setAttentionRun] = useState<string>();
  const [history, setHistory] = useState(false);
  const [setup, setSetup] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [detail, setDetail] = useState<{
    title: string;
    inspection?: {
      runId: string;
      test: Pick<PulseTest, "id" | "retry">;
      view: "details" | "logs";
      live: boolean;
    };
    text?: string;
    compare?: string;
    rerunId?: string;
    gallery?: {
      runId: string;
      testId: string;
      indices: number[];
      initial: number;
    };
    source?: { file: string; text: string };
    wide?: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ["cypress-pulse", host.id, workspaceId, selected, filter, search],
    queryFn: () => read({ workspaceId, runId: selected, filter, search }),
    refetchInterval: (data) => (data.state.data?.runs.some(live) ? 2000 : 5000),
    staleTime: 1000,
    placeholderData: (previous) => previous,
  });
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const data = query.data;
  const run = data?.runs.find((item) => item.id === data.selectedId);
  const baselines = (data?.runs || []).filter(item => item.projectRoot === run?.projectRoot &&
    item.id !== run?.id && item.startedAt && item.startedAt < (run?.startedAt || "") &&
    item.passed + item.failed > 0).sort((a, b) =>
      Number(b.id === run?.rerunOf) - Number(a.id === run?.rerunOf) ||
      Number(b.browser === run?.browser) - Number(a.browser === run?.browser) ||
      (b.startedAt || "").localeCompare(a.startedAt || ""));
  const compare = useRpc(comparison);
  const diff = useQuery({
    // The final dashboard refresh can stop polling before the next comparison tick.
    queryKey: ["pulse-compare", host.id, workspaceId, run?.id, run?.status, detail?.compare],
    enabled: Boolean(run && detail?.compare),
    queryFn: () => compare({ workspaceId, runId: run!.id, baselineId: detail!.compare! }),
    refetchInterval: run && live(run) ? 3000 : false,
    retry: false,
  });
  async function showScreenshot(testId: string, index: number, title: string) {
    if (!run) return;
    const attachments =
      testId === "__spec_artifact__"
        ? run.artifacts
        : run.tests.find((test) => test.id === testId)?.attachments || [];
    const chosen = attachments[index];
    if (!chosen) return;
    const indices = attachments
      .map((item, i) => ({ item, i }))
      .filter(
        ({ item }) =>
          item.kind === chosen.kind &&
          (testId !== "__spec_artifact__" ||
            ("file" in item &&
              specKey(String(item.file), run.projectRoot) ===
                specKey(
                  String((chosen as { file?: string }).file),
                  run.projectRoot,
                ))),
      )
      .map(({ i }) => i);
    setDetail({
      title: `${title} · ${chosen.kind === "video" ? "Video" : "Screenshots"}`,
      gallery: {
        runId: run.id,
        testId,
        indices,
        initial: indices.indexOf(index),
      },
      wide: true,
    });
  }
  async function showReport(testId?: string) {
    if (!run) return;
    setBusy(true);
    try {
      const result = await report({ workspaceId, runId: run.id, testId });
      setDetail({
        title: testId ? "Test failure" : "Spec report",
        text: result.text,
      });
    } catch (error) {
      setDetail({ title: "Report unavailable", text: String(error) });
    } finally {
      setBusy(false);
    }
  }
  async function showSource(file: string, runId = run?.id) {
    if (!runId) return;
    setBusy(true);
    setDetail({
      title: basename(file),
      text: "Reading spec source…",
      wide: true,
    });
    try {
      const source = await readSource({ workspaceId, runId, file });
      setDetail({ title: basename(file), source, wide: true });
    } catch (error) {
      setDetail({ title: "Source unavailable", text: String(error) });
    } finally {
      setBusy(false);
    }
  }
  const groups =
    run?.specs.filter(
      (spec) =>
        filter === "all" ||
        (filter === "flaky"
          ? spec.flaky > 0
          : filter === "skipped"
            ? spec.skipped + spec.pending > 0
            : spec.failed > 0),
    ) || [];
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface0 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 8,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        <Action
          label="Recent runs"
          icon={history ? "ChevronDown" : "History"}
          colors={colors}
          selected={history}
          disabled={!data?.runs.length}
          onPress={() => setHistory((value) => !value)}
        />
        <View style={{ flex: 1 }} />
        <Action
          label="Settings"
          icon="Settings"
          colors={colors}
          onPress={onSettings}
        />
        <Action
          label="Agent setup"
          icon="Bot"
          colors={colors}
          selected={setup}
          onPress={() => setSetup((value) => !value)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Refresh runs"
          onPress={() => {
            void query.refetch();
          }}
          style={({ pressed }) => ({
            width: 40,
            height: 40,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 6,
            backgroundColor: pressed ? colors.surface2 : "transparent",
          })}
        >
          <Icon name="RefreshCw" size={14} color={colors.foregroundMuted} />
        </Pressable>
      </View>
      <ScrollView
        contentContainerStyle={{ padding: layout.compact ? 12 : 16, gap: 12 }}
      >
        <AgentSetup colors={colors} hostId={host.id} expanded={setup} />
        {history && data ? (
          <View style={{ gap: 4 }}>
            <Text
              style={{
                color: colors.foregroundMuted,
                fontSize: 11,
                marginBottom: 4,
              }}
            >
              RECENT RUNS
            </Text>
            {selected && <Action label="Follow latest run" colors={colors}
              onPress={() => {
                setSelected(undefined);
                setHistory(false);
                setSearch("");
                setFilter("all");
              }} />}
            {data.runs.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected: item.id === run?.id }}
                onPress={() => {
                  setSelected(item.id);
                  setHistory(false);
                  setFilter("all");
                  setSearch("");
                }}
                style={({ pressed }) => ({
                  minHeight: 44,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  paddingHorizontal: 8,
                  borderRadius: 6,
                  backgroundColor:
                    item.id === run?.id || pressed
                      ? colors.surface1
                      : "transparent",
                })}
              >
                <StatusIcon
                  status={item.status}
                  size={14}
                  color={tone(item.status, colors)}
                />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text
                    numberOfLines={1}
                    style={{ color: colors.foreground, fontSize: 12 }}
                  >
                    {item.batch ? `${item.batch.position}/${item.batch.total} · ${basename(item.batch.file)}` : basename(item.projectRoot)}
                  </Text>
                  <Text style={{ color: colors.foregroundMuted, fontSize: 10 }}>
                    {item.mode} · {item.status}{item.rerunOf ? " · rerun" : ""}
                  </Text>
                </View>
                <Text
                  style={{
                    color: colors.foregroundMuted,
                    fontSize: 10,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {new Date(item.startedAt || item.updatedAt).toLocaleString(
                    undefined,
                    {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    },
                  )}
                </Text>
              </Pressable>
            ))}
            <Divider colors={colors} />
          </View>
        ) : null}
        {query.isLoading ? (
          <Text style={{ color: colors.foregroundMuted, fontSize: 12 }}>
            Looking for Cypress runs…
          </Text>
        ) : null}
        {query.error ? (
          <View style={{ gap: 8 }}>
            <Text
              selectable
              style={{ color: colors.statusDanger, fontSize: 12 }}
            >
              {query.error.message}
            </Text>
            <Action
              label="Try again"
              colors={colors}
              onPress={() => {
                void query.refetch();
              }}
            />
          </View>
        ) : null}
        {data?.notices.map((notice) => (
          <Text
            key={notice}
            selectable
            style={{
              color: colors.foregroundMuted,
              fontSize: 12,
              lineHeight: 18,
            }}
          >
            {notice}
          </Text>
        ))}
        {data && !run ? (
          <View style={{ paddingVertical: 24, gap: 12 }}>
            <Icon
              name="FlaskConical"
              size={24}
              color={colors.foregroundMuted}
            />
            <Text
              style={{
                color: colors.foreground,
                fontSize: 18,
                fontWeight: "600",
              }}
            >
              No test runs yet
            </Text>
            <Text
              style={{
                color: colors.foregroundMuted,
                fontSize: 12,
                lineHeight: 19,
              }}
            >
              Ask your agent to run Cypress with the Cypress Pulse skill. Or
              open Cypress in this project and select a Chromium browser.
            </Text>
            {data.helper ? (
              <View style={{ alignSelf: "flex-start" }}>
                <Action
                  label="Copy launch command"
                  icon="Copy"
                  colors={colors}
                  onPress={() => {
                    void copyText(
                      `node ${JSON.stringify(data.helper)} run --project . --`,
                    );
                  }}
                />
              </View>
            ) : null}
          </View>
        ) : null}
        {run ? (
          <>
            <RunSummary run={run} colors={colors} now={now} />
            <View style={{ gap: 2 }}>
            {run.rerunOf && <Text style={{ color: colors.foregroundMuted, fontSize: 11 }}>Rerun of {run.rerunOf.slice(-6)}</Text>}
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center" }}>
              {run.status === "failed" && (
                <Action icon="RotateCw" label="Rerun failed suites" colors={colors} disabled={busy} onPress={async () => {
                  setBusy(true);
                  try {
                    const { preview } = await rerun({ workspaceId, runId: run.id });
                    setDetail({ title: "Review failed suites", text: preview, rerunId: run.id });
                  } catch (error) {
                    setDetail({ title: "Rerun unavailable", text: String(error) });
                  } finally { setBusy(false); }
                }} />
              )}
              <Action icon="GitCompare" label="Compare runs" colors={colors} onPress={() =>
                setDetail({ title: "Compare runs", wide: true, compare: baselines[0]?.id,
                  text: "No earlier run with retained test results for this project." })} />
            {run.failed > 0 || run.resultCounts?.failed || run.errors.length > 0 ||
            ["interrupted", "error", "failed"].includes(run.status) ? (
                <Action
                  label="Copy failure report"
                  icon="Copy"
                  colors={colors}
                  onPress={() => {
                    void readFailures({ workspaceId, runId: run.id })
                      .then(({ text }) => copyText(text))
                      .then(() => toast.show("Run failure report copied"))
                      .catch(() => toast.error("Could not copy the report. Refresh the run and try again."));
                  }}
                />
            ) : null}
            </View>
            {run.attention?.length ? (
              <View style={{ gap: 4 }}>
                <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                  <Action
                    label={`Needs attention · ${run.attention.length} ${run.attention.length === 1 ? "suite" : "suites"}`}
                    icon={attentionRun === run.id ? "ChevronDown" : "ChevronRight"}
                    colors={colors}
                    onPress={() => setAttentionRun(attentionRun === run.id ? undefined : run.id)}
                  />
                  {run.attention[0].first && (
                    <Action label="Open first result" colors={colors} onPress={() => {
                      const test = run.attention![0].first!;
                      setDetail({ title: test.title, wide: true,
                        inspection: { runId: run.id, test, view: "details", live: live(run) } });
                    }} />
                  )}
                </View>
                {attentionRun === run.id && run.attention.map(item => (
                  <View key={item.file} style={{ gap: 2 }}>
                    <Text style={{ color: colors.foreground, fontSize: 12 }}>{item.file}</Text>
                    <Text style={{ color: colors.foregroundMuted, fontSize: 12 }}>
                      {[item.failed && `${item.failed} failed`, item.flaky && `${item.flaky} flaky`,
                        item.interrupted && "Interrupted"].filter(Boolean).join(" · ")}
                    </Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                      <Action label="Show suite" colors={colors} onPress={() => {
                        setSearch(item.file);
                        setFilter("all");
                        setAttentionRun(undefined);
                      }} />
                      {item.first && <Action label="Test details" colors={colors} onPress={() =>
                        setDetail({ title: item.first!.title, wide: true,
                          inspection: { runId: run.id, test: item.first!, view: "details", live: live(run) } })
                      } />}
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={{ color: colors.foregroundMuted, fontSize: 12 }}>
                {run.errors.length || run.failed || ["failed", "error", "interrupted", "disconnected"].includes(run.status)
                  ? "Incomplete results · suite details unavailable"
                  : run.batch?.failed ? "No issues in this suite · see earlier failures in Recent runs"
                  : live(run) ? "Nothing needs attention so far" : "Nothing needs attention"}
              </Text>
            )}
            </View>
            <Divider colors={colors} />
            {run.errors.length ? (
              <View style={{ gap: 8 }}>
                {run.errors.map((error) => (
                  <Text
                    key={error}
                    selectable
                    style={{
                      color: colors.statusDanger,
                      fontSize: 12,
                      lineHeight: 18,
                    }}
                  >
                    {error}
                  </Text>
                ))}
              </View>
            ) : null}
            {run.status === "empty" ? (
              <Text
                style={{
                  color: colors.foregroundMuted,
                  fontSize: 12,
                  lineHeight: 18,
                }}
              >
                No tests passed or failed. Check the selected specs and skipped
                tests.
              </Text>
            ) : null}
            <View style={{ gap: 10 }}>
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Text
                  style={{
                    flexGrow: 1,
                    flexShrink: 0,
                    color: colors.foreground,
                    fontSize: 13,
                    fontWeight: "600",
                  }}
                >
                  Spec files
                </Text>
                <View style={{ maxWidth: "100%", flexShrink: 0 }}>
                  <ScrollView
                    horizontal
                    style={{ flexGrow: 0 }}
                    contentContainerStyle={{ flexDirection: "row", gap: 4 }}
                  >
                    <Action
                      label="All"
                      colors={colors}
                      selected={filter === "all"}
                      onPress={() => setFilter("all")}
                    />
                    <Action
                      label="Failed"
                      count={run.resultCounts?.failed}
                      colors={colors}
                      selected={filter === "failed"}
                      onPress={() => setFilter("failed")}
                    />
                    <Action
                      label="Flaky"
                      count={run.resultCounts?.flaky}
                      colors={colors}
                      selected={filter === "flaky"}
                      onPress={() => setFilter("flaky")}
                    />
                    <Action
                      label="Skipped / Disabled"
                      count={run.resultCounts?.skipped}
                      colors={colors}
                      selected={filter === "skipped"}
                      onPress={() => setFilter("skipped")}
                    />
                  </ScrollView>
                </View>
              </View>
              <TextInput
                accessibilityLabel="Search tests and files"
                placeholder="Search tests and files"
                placeholderTextColor={colors.foregroundMuted}
                value={search}
                maxLength={500}
                onChangeText={setSearch}
                style={{
                  minHeight: 40,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 6,
                  paddingHorizontal: 10,
                  color: colors.foreground,
                  backgroundColor: colors.surface1,
                }}
              />
              {groups.map((spec) => (
                <SpecGroup
                  key={`${run.id}:${spec.file}:${filter}:${Boolean(search)}`}
                  spec={spec}
                  colors={colors}
                  filter={filter}
                  searching={Boolean(search)}
                  busy={busy}
                  truncated={Boolean(run.truncated)}
                  tests={run.tests
                    .filter(
                      (test) =>
                        specKey(test.file, run.projectRoot) === spec.file,
                    )
                    .map((test) =>
                      live(run) &&
                      run.source === "interactive" &&
                      test.status === "pending"
                        ? { ...test, status: "queued" }
                        : test,
                    )}
                  artifacts={run.artifacts
                    .map((item, index) => ({ ...item, index }))
                    .filter(
                      (item) =>
                        specKey(item.file, run.projectRoot) === spec.file,
                    )}
                  onInspect={(test, view) =>
                    setDetail({
                      title: `${test.title} · ${view === "logs" ? "Logs" : "Test details"}`,
                      inspection: {
                        runId: run.id,
                        test,
                        view,
                        live: live(run),
                      },
                      wide: true,
                    })
                  }
                  onSource={(file) => {
                    void showSource(file);
                  }}
                  onPreview={(test, index) => {
                    void showScreenshot(test.id, index, test.title);
                  }}
                  onArtifact={(index) => {
                    void showScreenshot("__spec_artifact__", index, spec.file);
                  }}
                  onReport={
                    run.source === "interactive"
                      ? (id) => {
                          void showReport(id);
                        }
                      : undefined
                  }
                />
              ))}
              {!groups.length ? (
                <Text
                  style={{
                    color: colors.foregroundMuted,
                    fontSize: 12,
                    lineHeight: 18,
                  }}
                >
                  {search
                    ? "No tests or files match your search and selected filter."
                    : filter === "skipped"
                      ? `No skipped or disabled tests${live(run) ? " so far" : ""}.`
                      : filter === "flaky"
                        ? `No flaky tests${live(run) ? " so far" : ""}.`
                        : filter === "failed"
                          ? `No failures${live(run) ? " so far" : ""}.`
                          : live(run)
                            ? "Waiting for the first spec…"
                            : "No spec details available."}
                </Text>
              ) : null}
              {run.truncated ? (
                <Text
                  style={{
                    color: colors.foregroundMuted,
                    fontSize: 11,
                    lineHeight: 17,
                  }}
                >
                  Showing up to 300 test details, with failures and running
                  tests first. File counts cover the full run.
                </Text>
              ) : null}
            </View>
            {run.source === "interactive" ? (
              <View style={{ alignSelf: "flex-start" }}>
                <Action
                  label="Spec report"
                  icon="FileText"
                  colors={colors}
                  disabled={busy || !run.startedAt}
                  onPress={() => {
                    void showReport();
                  }}
                />
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
      <DetailModal
        title={detail?.title || "Details"}
        open={Boolean(detail)}
        wide={Boolean(detail?.wide)}
        colors={colors}
        close={() => setDetail(null)}
      >
        {detail?.rerunId ? (
          <ScrollView>
            <Text selectable style={{ color: colors.foreground }}>{detail.text}</Text>
            <Action label="Start rerun" primary colors={colors} disabled={busy}
              onPress={async () => {
                setBusy(true);
                try {
                  const launched = await rerun({ workspaceId, runId: detail.rerunId!, confirm: detail.text! });
                  setDetail(null);
                  setSelected(launched.runId);
                  void query.refetch();
                  setSearch("");
                  setFilter("all");
                  toast.show("Rerun started");
                } catch (error) { toast.error(String(error)); }
                finally { setBusy(false); }
              }} />
          </ScrollView>
        ) : detail?.compare && run ? (
          <ScrollView contentContainerStyle={{ gap: 10 }}>
            <Text style={{ color: colors.foreground }}>Choose baseline</Text>
            <ScrollView horizontal>
              {baselines.map(item => (
                <Action key={item.id} colors={colors} selected={item.id === detail.compare}
                  label={`${item.id === run.rerunOf ? "Original · " : ""}${new Date(item.startedAt!).toLocaleString()} · ${item.browser} · ${item.id.slice(-6)}`}
                  onPress={() => setDetail({ ...detail, compare: item.id })} />
              ))}
            </ScrollView>
            <Text style={{ color: colors.foregroundMuted }}>
              {diff.error?.message || diff.data?.scope || "Comparing results…"}
            </Text>
            {diff.data?.provisional && <Text style={{ color: colors.statusWarning }}>
              Provisional comparison · execution incomplete
            </Text>}
            {diff.data?.rows.length === 0 && <Text style={{ color: colors.foreground }}>No differences found.</Text>}
            {diff.data?.rows.map((row, i) => (
              <View key={i} style={{ gap: 4 }}>
                <Divider colors={colors} />
                <Text style={{ color: colors.foreground }}>{row.label} · {row.title}</Text>
                <Text style={{ color: colors.foregroundMuted }}>{row.file}</Text>
                <View style={{ flexDirection: "row" }}>
                  {(["current", "baseline"] as const).map(side => {
                    const test = row[side];
                    if (!test) return null;
                    const runId = side === "current" ? run.id : detail.compare!;
                    return <Action key={side} colors={colors} label={side === "current" ? "Current" : "Baseline"}
                      onPress={() => setDetail({ title: test.title, wide: true,
                        inspection: { runId, test, view: "details", live: side === "current" && live(run) } })} />;
                  })}
                </View>
              </View>
            ))}
          </ScrollView>
        ) : detail?.inspection ? (
          <TestInspection
            key={`${detail.inspection.runId}:${detail.inspection.test.id}:${detail.inspection.view}`}
            workspaceId={workspaceId}
            {...detail.inspection}
            onOpenSource={(file) => {
              void showSource(file, detail.inspection!.runId);
            }}
            colors={colors}
          />
        ) : detail?.gallery ? (
          <MediaGallery
            key={`${detail.gallery.runId}:${detail.title}`}
            gallery={detail.gallery}
            workspaceId={workspaceId}
            runId={detail.gallery.runId}
            colors={colors}
          />
        ) : detail?.source ? (
          <SourcePreview
            file={detail.source.file}
            text={detail.source.text}
            colors={colors}
          />
        ) : (
          <Text
            selectable
            style={{ color: colors.foreground, fontSize: 12, lineHeight: 18 }}
          >
            {detail?.text}
          </Text>
        )}
      </DetailModal>
    </View>
  );
}
