import { useMemo, type ReactNode } from "react";
import type { Preview } from "../shared/rpc";
import { Platform, Text, View } from "react-native";
import {
  FlatList,
  ScrollView,
  copyText,
  useToast,
} from "@getpaseo/plugin/client/react-native";
import { Action, type Colors } from "./ui";

export function SourcePreview({
  file,
  text,
  spans,
  colors,
  fullFile = false,
  startLine = 1,
  endLine,
}: Preview & {
  colors: Colors;
  fullFile?: boolean;
  startLine?: number;
  endLine?: number;
}) {
  const toast = useToast();
  const value = useMemo(() => text.replace(/\r\n/g, "\n"), [text]);
  const lines = useMemo(() => value.split("\n"), [value]);
  const native = Platform.OS !== "web";
  const code = useMemo(() => {
    let previousEnd = 0;
    const valid = spans?.every(([start, end]) => {
      if (start < previousEnd || start >= end || end > value.length) return false;
      previousEnd = end;
      return true;
    });
    if (!valid || !spans?.length) return native ? lines : [value];
    const palette = {
      keyword: colors.accent, type: colors.accent, call: colors.statusWarning,
      cypress: colors.accent, string: colors.statusSuccess,
      number: colors.statusWarning, comment: colors.foregroundMuted,
    };
    // Native rows share the original UTF-16 offsets, including multiline tokens.
    let offset = 0;
    let token = 0;
    return (native ? lines : [value]).map(line => {
      const pieces: ReactNode[] = [];
      const limit = offset + line.length;
      while (token < spans.length && spans[token][0] < limit) {
        const [start, end, role] = spans[token];
        if (start > offset) pieces.push(value.slice(offset, start));
        const from = Math.max(offset, start);
        offset = Math.min(end, limit);
        if (from < offset) {
          pieces.push(
            <Text key={start} style={{
              color: palette[role],
              fontWeight: role === "cypress" ? "600" : "400",
              fontStyle: role === "comment" ? "italic" : "normal",
            }}>{value.slice(from, offset)}</Text>,
          );
        }
        if (end > limit) break;
        token++;
      }
      if (offset < limit) pieces.push(value.slice(offset, limit));
      offset = limit + 1;
      return pieces;
    });
  }, [value, lines, spans, colors, native]);
  const header = (
    <View style={{ gap: 12 }}>
      <Text
        selectable
        style={{ color: colors.foregroundMuted, fontSize: 11, lineHeight: 17 }}
      >
        {file}
        {endLine ? `:${startLine}–${endLine}` : ""}
        {"\n"}Read-only · current file contents
      </Text>
      <View style={{ alignSelf: "flex-start" }}>
        <Action
          label="Copy source"
          icon="Copy"
          colors={colors}
          onPress={() => {
            void copyText(text)
              .then(() => toast.show("Source copied"))
              .catch(() =>
                toast.error(
                  "Could not copy the source. Select the text to copy it.",
                ),
              );
          }}
        />
      </View>
    </View>
  );
  if (native) {
    // Keep numbers beside wrapped code. Only full files own the vertical list,
    // since snippets already scroll inside the test details sheet.
    const font = { fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace", fontSize: 12, lineHeight: 19 };
    const digits = String(startLine + lines.length - 1).length;
    const renderLine = ({ item, index }: { item: ReactNode; index: number }) => (
      <View key={index} style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <Text accessible={false} style={{ ...font, color: colors.foregroundMuted }}>
          {String(startLine + index).padStart(digits, "\u00a0")}
        </Text>
        <Text selectable style={{ ...font, flex: 1, minWidth: 0, color: colors.foreground }}>
          {item}
        </Text>
      </View>
    );
    if (fullFile) {
      return (
        <FlatList
          style={{ flex: 1 }}
          data={code}
          keyExtractor={(_, index) => String(startLine + index)}
          ListHeaderComponent={header}
          ListHeaderComponentStyle={{ marginBottom: 12 }}
          renderItem={renderLine}
        />
      );
    }
    return (
      <View style={{ gap: 12 }}>
        {header}
        <View>{code.map((item, index) => renderLine({ item, index }))}</View>
      </View>
    );
  }
  return (
    <View style={{ gap: 12 }}>
      {header}
      <ScrollView
        horizontal
        style={{ flexGrow: 0 }}
        contentContainerStyle={{ alignItems: "flex-start", gap: 16 }}
      >
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            color: colors.foregroundMuted,
            fontFamily: "monospace",
            fontSize: 12,
            lineHeight: 19,
            textAlign: "right",
          }}
        >
          {lines.map((_, index) => index + startLine).join("\n")}
        </Text>
        <Text
          selectable
          style={{
            color: colors.foreground,
            fontFamily: "monospace",
            fontSize: 12,
            lineHeight: 19,
          }}
        >
          {code[0]}
        </Text>
      </ScrollView>
    </View>
  );
}
