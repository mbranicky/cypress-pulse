import { Pressable, Text, View } from "react-native";
import type { PulseRun } from "../shared/rpc";
import { tone, type Colors } from "./ui";

export function RunCard({ run, colors, heading, choose }: {
  run: PulseRun;
  colors: Colors;
  heading: string;
  choose?: () => void;
}) {
  const files = run.comparisonFiles || [];
  const info = [run.startedAt && new Date(run.startedAt).toLocaleString(),
    run.browser, run.mode, run.id.slice(-6)].filter(Boolean).join(" · ");
  const content = (
    <View style={{ gap: 6, padding: 12, borderRadius: 8, borderWidth: 1,
      borderColor: colors.border, backgroundColor: colors.surface2 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 6 }}>
        <Text style={{ color: colors.foreground, fontWeight: "600" }}>{heading}</Text>
        <Text style={{ color: tone(run.status, colors) }}>{run.status}</Text>
      </View>
      <Text selectable={!choose} style={{ color: colors.foreground, fontSize: 13 }}>
        {files.slice(0, 3).join("\n") || "No spec recorded"}
        {files.length > 3 ? `\n+ ${files.length - 3} more files` : ""}
      </Text>
      <Text style={{ color: colors.foregroundMuted, fontSize: 12 }}>{info}</Text>
      <Text style={{ color: colors.foreground, fontSize: 12 }}>
        {Math.max(0, run.passed - run.flaky)} passed · {run.failed} failed · {run.flaky} flaky
      </Text>
    </View>
  );
  return choose ? (
    <Pressable accessibilityRole="button" onPress={choose}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      {content}
    </Pressable>
  ) : <View style={{ flexGrow: 1, flexBasis: 310, flexShrink: 1 }}>{content}</View>;
}
