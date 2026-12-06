import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

import { shouldStackActiveQuestSummary } from "../apps/mobile/src/layout/activeQuestLayout";
import { getTodayDashboardLayout, MOBILE_CONTENT_HORIZONTAL_PADDING } from "../apps/mobile/src/layout/todayDashboardLayout";
import { shouldSplitQuestCatalog } from "../apps/mobile/src/layout/questCatalogLayout";

const layout = (width: number, fontScale = 1, safeLeft = 0, safeRight = 0) => getTodayDashboardLayout({ width, fontScale, safeLeft, safeRight });

test("iPhone Duo simulator display metrics exercise compact and expanded layouts", () => {
  // Xcode 27.2 device profile: outer 1398px/3, inner 2007px/3.
  // Insets here are representative test inputs, not measured device insets.
  const folded = 1398 / 3;
  const unfolded = 2007 / 3;
  const catalog = (width: number, extraInsets: number) => shouldSplitQuestCatalog({ contentWidth: width - extraInsets - MOBILE_CONTENT_HORIZONTAL_PADDING * 2, fontScale: 1 });
  assert.equal(layout(folded).mode, "single");
  assert.equal(catalog(folded, 0), false);
  assert.equal(layout(unfolded, 1, 0, 24).mode, "two-pane");
  assert.equal(catalog(unfolded, 24), true);
  assert.equal(layout(unfolded, 1, 0, 48).mode, "single");
  assert.equal(catalog(unfolded, 48), false);
});

test("Home chooses two usable panes only at a genuinely expanded window width", () => {
  for (const width of [320, 360, 393, 430, 600, 635]) {
    assert.deepEqual(layout(width), { mode: "single", paneWidth: undefined });
  }
  assert.deepEqual(layout(636), { mode: "two-pane", paneWidth: 300 });
  assert.deepEqual(layout(680), { mode: "two-pane", paneWidth: 322 });
  assert.deepEqual(layout(900), { mode: "two-pane", paneWidth: 432 });
  assert.deepEqual(layout(1600), { mode: "two-pane", paneWidth: 532 }, "cap stretched cards on very wide screens");
});

test("safe areas and enlarged text can return an expanded window to one column", () => {
  assert.equal(layout(680, 1, 24, 24).mode, "single");
  assert.equal(layout(680, 1.2).mode, "single");
  assert.equal(layout(900, 1.4).mode, "two-pane");
  assert.equal(layout(900, 1.5).mode, "single");
  assert.equal(layout(Number.NaN).mode, "single");
});

test("proof summaries use the available pane rather than full unfolded width", () => {
  const unfolded = layout(680);
  assert.equal(unfolded.mode, "two-pane");
  assert.equal(shouldStackActiveQuestSummary({ width: unfolded.paneWidth!, fontScale: 1 }), true);
  assert.equal(shouldStackActiveQuestSummary({ width: 680, fontScale: 1 }), false);
  assert.equal(shouldStackActiveQuestSummary({ width: layout(900).paneWidth!, fontScale: 1 }), false);
});

test("the actual native Home preserves its card and modal hierarchy during live resizing", () => {
  const source = ts.createSourceFile("App.tsx", readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const dashboard = source.statements.find((statement): statement is ts.FunctionDeclaration => ts.isFunctionDeclaration(statement) && statement.name?.text === "TodayDashboard");
  assert.ok(dashboard?.body);
  const styleUses: ts.Identifier[] = [];
  const searchableCards = ["activeSoloSection", "activeMultiplayerSection", "trophyCabinetSection"];
  const foundCardCount = new Map<string, number>();
  const retainedComponents = ["GuestSoloSummary", "SoloAccountPendingPanel", "CurrentSideQuestDetailModal", "JoinedMultiplayerQuestModal", "CompletionCelebrationOverlay", "ActiveQuestMiniProofBoard", "ActiveQuestFailureSummary", "ActiveQuestNoGameSummary"];
  const foundComponentCount = new Map<string, number>();
  function visit(node: ts.Node) {
    if (ts.isIdentifier(node) && node.text === "wideHome" && !ts.isVariableDeclaration(node.parent)) styleUses.push(node);
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const style = node.attributes.properties.find((prop): prop is ts.JsxAttribute => ts.isJsxAttribute(prop) && prop.name.getText(source) === "style");
      const card = searchableCards.find((name) => style?.initializer?.getText(source) === `{compactStyles.${name}}`);
      if (card) foundCardCount.set(card, (foundCardCount.get(card) ?? 0) + 1);
      const name = node.tagName.getText(source);
      if (retainedComponents.includes(name)) foundComponentCount.set(name, (foundComponentCount.get(name) ?? 0) + 1);
      if (["ActiveQuestMiniProofBoard", "ActiveQuestFailureSummary", "ActiveQuestNoGameSummary"].includes(name)) {
        assert.match(node.getText(source), /summaryWidth=\{homeLayout\.paneWidth\}/);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(dashboard.body);
  assert.ok(styleUses.length > 0);
  for (const use of styleUses) {
    let enclosing: ts.Node = use;
    while (enclosing.parent && !ts.isJsxAttribute(enclosing) && !ts.isStatement(enclosing)) enclosing = enclosing.parent;
    assert.ok(ts.isJsxAttribute(enclosing) && enclosing.name.getText(source) === "style", "breakpoint must affect styles, not lifecycle or card keys");
  }
  for (const name of searchableCards) assert.equal(foundCardCount.get(name), 1, name);
  for (const name of retainedComponents) assert.equal(foundComponentCount.get(name), name === "JoinedMultiplayerQuestModal" ? 2 : 1, name);
});
