import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import { jsx, jsxs, Fragment } from "react/jsx-runtime";

const source = await readFile(new URL("./source-preview.tsx", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  fileName: "source-preview.tsx",
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
});

// Exercise the component's platform branches without loading a native bridge.
function preview(os, props) {
  const exports = {};
  const modules = {
    react: { useMemo: fn => fn() },
    "react/jsx-runtime": { jsx, jsxs, Fragment },
    "react-native": { Platform: { OS: os }, Text: "Text", View: "View" },
    "@getpaseo/plugin/client/react-native": {
      FlatList: "FlatList", ScrollView: "ScrollView", useToast: () => ({}),
    },
    "./ui": { Action: "Action" },
  };
  vm.runInNewContext(outputText, { exports, require: name => modules[name] });
  return exports.SourcePreview({
    file: "EditorTabsTestSuite.cy.ts", colors: { foregroundMuted: "muted", statusSuccess: "green" },
    fullFile: true, ...props,
  });
}

function content(node) {
  if (Array.isArray(node)) return node.map(content).join("");
  return typeof node === "string" ? node : content(node.props.children);
}

test("iOS pairs each number with wrapped selectable code, preserving multiline spans", () => {
  const text = "/* 🛒\r\n\r\nend */\r\ncy.get('tabs')\r\n";
  const normalized = text.replaceAll("\r\n", "\n");
  const start = normalized.indexOf("'tabs'");
  const list = preview("ios", { text, spans: [
    [0, normalized.indexOf("*/") + 2, "comment"], [start, start + 6, "string"],
  ] });
  assert.equal(list.type, "FlatList");
  const lines = normalized.split("\n");
  assert.equal(list.props.data.length, lines.length);
  list.props.data.forEach((item, index) => {
    const [number, code] = list.props.renderItem({ item, index }).props.children;
    assert.equal(content(number).trim(), String(index + 1));
    assert.equal(content(code), lines[index]);
    assert.equal(code.props.selectable, true);
    assert.equal(code.props.style.flex, 1);
    if (index === 2) assert.equal(item[0].props.style.color, "muted");
    if (index === 3) assert.equal(item[1].props.style.color, "green");
  });
});

test("plain text fallback keeps the final line of a long mobile file", () => {
  const text = "cy.get('button').click()\n".repeat(9000) + "last";
  const list = preview("ios", { text });
  const row = list.props.renderItem({ index: 9000, item: list.props.data[9000] });
  assert.equal(content(row), "9001last");
});

test("inline test snippets retain original line numbers without nesting a list", () => {
  const view = preview("ios", { text: "it('cart', () => {})", startLine: 172, fullFile: false });
  assert.equal(content(view.props.children[1]), "172it('cart', () => {})");
});

test("desktop retains horizontal scrolling and selectable source", () => {
  const text = "const a = 1;\nconst b = 2;";
  const view = preview("web", { text, spans: [[0, 5, "keyword"]] });
  const scroll = view.props.children[1];
  assert.equal(scroll.props.horizontal, true);
  assert.equal(content(scroll.props.children[1]), text);
});
