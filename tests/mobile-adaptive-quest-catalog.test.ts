import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { catalogDetailId, catalogPreviewId, dismissCatalogPreview, getQuestCatalogLayout, previewCatalogQuest, QUEST_CATALOG_PANE_GAP, questCatalogPreviewOffset, shouldShowCompactCatalogPreview, shouldSplitQuestCatalog, transitionCatalogDetail, type QuestCatalogSelection } from "../apps/mobile/src/layout/questCatalogLayout";

const app = readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
const ast = ts.createSourceFile("App.tsx", app, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function functionNamed(nodes: readonly ts.Statement[], name: string) {
  const found = nodes.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(found?.body, name);
  return found;
}
const board = functionNamed(ast.statements, "QuestBoardDashboard");
const preview = functionNamed(ast.statements, "QuestCatalogPreview");

test("effective usable width activates two panes on unfolded phone and tablet, not compact or enlarged-text widths", () => {
  for (const width of [0, 340, 392, 460, 619, NaN, -20]) assert.equal(shouldSplitQuestCatalog({ contentWidth: width, fontScale: 1 }), false, String(width));
  for (const width of [620, 636, 653, 748, 1024]) assert.equal(shouldSplitQuestCatalog({ contentWidth: width, fontScale: 1 }), true, String(width));
  assert.equal(shouldSplitQuestCatalog({ contentWidth: 653, fontScale: 1.2 }), false);
  assert.equal(shouldSplitQuestCatalog({ contentWidth: 780, fontScale: 1.25 }), true);
  assert.equal(shouldSplitQuestCatalog({ contentWidth: 820, fontScale: 1.5 }), false);
  assert.equal(shouldSplitQuestCatalog({ contentWidth: 619, fontScale: 0.8 }), false);
});

test("the actual unfolded widths reserve two balanced readable panes after one gutter", () => {
  // 649–654dp represent approximately 669–674dp windows minus shell padding.
  for (const [contentWidth, fontScale] of [[620, 1], [649, 1], [654, 1], [780, 1.25], [960, 1.5], [1024, 1]]) {
    const layout = getQuestCatalogLayout({ contentWidth, fontScale });
    assert.equal(layout.mode, "two-pane", `${contentWidth}dp at ${fontScale} font scale`);
    if (layout.mode !== "two-pane") throw new Error("two-pane layout expected");
    assert.ok(layout.listWidth / fontScale >= 300);
    assert.ok(layout.previewWidth / fontScale >= 300);
    assert.ok(Math.abs(layout.listWidth + layout.previewWidth + QUEST_CATALOG_PANE_GAP - contentWidth) < 1e-8);
    assert.ok(layout.listWidth >= layout.previewWidth);
    assert.ok(layout.listWidth / layout.previewWidth <= 1.05 + 1e-8);
  }
  assert.deepEqual(getQuestCatalogLayout({ contentWidth: 649, fontScale: 1.2 }), { mode: "single", listWidth: undefined, previewWidth: undefined });
  assert.deepEqual(getQuestCatalogLayout({ contentWidth: 392, fontScale: 1 }), { mode: "single", listWidth: undefined, previewWidth: undefined });
});

test("native catalog applies exact numeric pane widths only when split, not intrinsic flex ratios", () => {
  const source = board.getText(ast);
  assert.match(source, /const catalogPaneLayout = getQuestCatalogLayout\(\{ contentWidth: Math\.min\(catalogLayout\.width, Math\.max\(0, windowWidth - catalogInsets\.left - catalogInsets\.right - MOBILE_CONTENT_HORIZONTAL_PADDING \* 2\)\), fontScale \}\);/);
  assert.match(source, /const splitCatalog = catalogPaneLayout\.mode === "two-pane";/);
  assert.match(source, /splitCatalog \? \[compactStyles\.catalogListColumn, \{ width: catalogPaneLayout\.listWidth \}\] : undefined/);
  assert.match(source, /splitCatalog \? \[compactStyles\.catalogPreviewColumn, \{ width: catalogPaneLayout\.previewWidth, transform: \[\{ translateY: previewOffset \}\] \}\] : compactStyles\.catalogPreviewCompact/);
  assert.match(app, /catalogSplit: \{[^}]*gap: QUEST_CATALOG_PANE_GAP/);
  for (const column of ["catalogListColumn", "catalogPreviewColumn"]) {
    assert.match(app, new RegExp(`${column}: \\{ flexGrow: 0, flexShrink: 0, minWidth: 0 \\}`));
  }
});

test("the preview follows the shared outer scroll within the catalog only", () => {
  const offset = (scrollY: number, splitHeight = 950, previewHeight = 340) => questCatalogPreviewOffset({ scrollY, catalogTop: 260, splitHeight, previewHeight });
  assert.equal(offset(100), 0);
  assert.equal(offset(400), 150);
  assert.equal(offset(900), 610);
  assert.equal(offset(400, 200, 340), 0);
  assert.equal(offset(400, 950, 0), 0);
  assert.equal(offset(NaN), 0);
});

test("single selection never leaks beyond its current source or visible rows", () => {
  const selection = previewCatalogQuest("library", "private-quest");
  assert.equal(catalogPreviewId(selection, "library", ["private-quest"]), "private-quest");
  assert.equal(catalogPreviewId(selection, "library", []), null);
  assert.equal(catalogPreviewId(selection, "community", ["private-quest"]), null);
  assert.equal(catalogPreviewId(selection, "official", ["private-quest"]), null);
  assert.equal(catalogDetailId(selection, "custom-detail"), null);
});

test("only a previously selected, still-visible preview follows into compact layout", () => {
  assert.equal(shouldShowCompactCatalogPreview(false, null, null), false);
  for (const source of ["official", "community", "library"] as const) {
    const selection = previewCatalogQuest(source, "quest");
    assert.equal(shouldShowCompactCatalogPreview(false, selection, catalogPreviewId(selection, source, ["quest"])), true);
    assert.equal(shouldShowCompactCatalogPreview(true, selection, "quest"), false);
    assert.equal(shouldShowCompactCatalogPreview(false, selection, catalogPreviewId(selection, source, [])), false);
    assert.equal(shouldShowCompactCatalogPreview(false, selection, catalogPreviewId(selection, source === "official" ? "library" : "official", ["quest"])), false);
    assert.equal(shouldShowCompactCatalogPreview(false, selection, "other"), false);
    assert.equal(dismissCatalogPreview(selection), null);
    const detail = transitionCatalogDetail(selection, source === "official" ? "official-detail" : "custom-detail", "quest");
    assert.equal(shouldShowCompactCatalogPreview(false, detail, "quest"), false);
    assert.deepEqual(dismissCatalogPreview(detail), detail, "a stale Back event cannot dismiss an open form");
  }
});

const names = ["setDetailChallengeId", "setCompletedDetailId", "setCustomDetailId", "setCurrentDetailOpen", "openOfficialCatalogQuest", "selectOfficialCatalogQuest", "selectCustomCatalogQuest"] as const;
const handlers = names.map((name) => functionNamed(board.body!.statements, name).getText(ast)).join("\n");
const compileHandlers = ts.transpileModule(handlers, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
const makeHandlers = new Function("splitCatalog", "signedIn", "activeId", "completedIds", "setCatalogSelection", "transitionCatalogDetail", "previewCatalogQuest", "onSelectChallenge", "Alert", "formatComingSoonDate", `${compileHandlers}\nreturn { ${names.join(",")} };`);

function fixture(initial: { signedIn: object | null; activeId?: string; completed?: string[] }) {
  let selection: QuestCatalogSelection | null = null;
  const selectCalls: string[] = [];
  const alertCalls: string[] = [];
  type Update = QuestCatalogSelection | null | ((current: QuestCatalogSelection | null) => QuestCatalogSelection | null);
  const render = (split: boolean) => makeHandlers(split, initial.signedIn, initial.activeId ?? null, new Set(initial.completed ?? []), (update: Update) => { selection = typeof update === "function" ? update(selection) : update; }, transitionCatalogDetail, previewCatalogQuest, (id: string, tab: string) => selectCalls.push(`${id}:${tab}`), { alert: (message: string) => alertCalls.push(message) }, () => null);
  return { render, selectCalls, alertCalls, getSelection: () => selection };
}
const liveQuest = (id: string) => ({ id, title: id, browseKind: "live" });

test("actual compact row handler preserves guest, account, active, completed and coming-soon routes", () => {
  for (const [signedIn, activeId, completed, id, presentation] of [
    [null, "active", ["completed"], "active", "official-detail"],
    [null, "active", ["completed"], "completed", "official-detail"],
    [{}, "active", ["completed"], "active", "current-detail"],
    [{}, "active", ["completed"], "completed", "completed-detail"],
    [{}, "active", ["completed"], "new", "official-detail"],
  ] as const) {
    const f = fixture({ signedIn, activeId, completed: [...completed] });
    f.render(false).selectOfficialCatalogQuest(liveQuest(id));
    assert.deepEqual(f.getSelection(), { id, source: null, presentation });
    assert.deepEqual(f.selectCalls, id === "new" ? ["new:sideQuests"] : []);
  }
  const f = fixture({ signedIn: {} });
  f.render(false).selectOfficialCatalogQuest({ id: "soon", title: "Soon", browseKind: "coming-soon" });
  assert.deepEqual(f.alertCalls, ["Soon"]);
  assert.equal(f.getSelection(), null);
});

test("actual wide row only selects a preview; Open uses the original route and width changes leave it open", () => {
  const f = fixture({ signedIn: {}, activeId: "active", completed: ["finished"] });
  f.render(true).selectOfficialCatalogQuest(liveQuest("new"));
  assert.deepEqual(f.getSelection(), { id: "new", source: "official", presentation: "preview" });
  assert.deepEqual(f.selectCalls, []);
  f.render(true).openOfficialCatalogQuest(liveQuest("new"));
  assert.deepEqual(f.getSelection(), { id: "new", source: "official", presentation: "official-detail" });
  assert.deepEqual(f.selectCalls, ["new:sideQuests"]);
  for (const split of [false, true, false]) {
    // A render with a different width does not dispatch, dismiss or reselect.
    f.render(split);
    assert.equal(catalogDetailId(f.getSelection(), "official-detail"), "new");
  }
  f.render(false).setDetailChallengeId(null);
  assert.deepEqual(f.getSelection(), { id: "new", source: "official", presentation: "preview" });
  assert.deepEqual(f.selectCalls, ["new:sideQuests"]);
});

test("wide selection, fold, explicit Open and return preserve the same official and custom route without auto-dispatch", () => {
  const f = fixture({ signedIn: {} });
  f.render(true).selectOfficialCatalogQuest(liveQuest("new"));
  const compact = f.render(false);
  assert.equal(shouldShowCompactCatalogPreview(false, f.getSelection(), "new"), true);
  assert.deepEqual(f.selectCalls, []);
  compact.openOfficialCatalogQuest(liveQuest("new"));
  assert.equal(catalogDetailId(f.getSelection(), "official-detail"), "new");
  assert.deepEqual(f.selectCalls, ["new:sideQuests"]);
  assert.equal(shouldShowCompactCatalogPreview(false, f.getSelection(), "new"), false);
  compact.setDetailChallengeId(null);
  assert.equal(shouldShowCompactCatalogPreview(false, f.getSelection(), "new"), true);
  assert.equal(dismissCatalogPreview(f.getSelection()), null);

  const c = fixture({ signedIn: {} });
  c.render(true).selectCustomCatalogQuest("library", { id: "custom" });
  const folded = c.render(false);
  assert.equal(shouldShowCompactCatalogPreview(false, c.getSelection(), "custom"), true);
  folded.setCustomDetailId("custom");
  assert.equal(catalogDetailId(c.getSelection(), "custom-detail"), "custom");
  folded.setCustomDetailId(null);
  assert.equal(shouldShowCompactCatalogPreview(false, c.getSelection(), "custom"), true);
  assert.deepEqual(c.selectCalls, []);
});

test("actual custom, current and completed transitions preserve one visible modal even when existing callbacks clear old routes", () => {
  const f = fixture({ signedIn: {}, activeId: "active" });
  const wide = f.render(true);
  wide.selectCustomCatalogQuest("library", { id: "custom" });
  wide.setCustomDetailId("custom");
  assert.equal(catalogDetailId(f.getSelection(), "custom-detail"), "custom");
  f.render(false);
  assert.equal(catalogDetailId(f.getSelection(), "custom-detail"), "custom");
  // Existing custom onViewResult sets completed, then closes the custom modal.
  wide.setCompletedDetailId("custom");
  wide.setCustomDetailId(null);
  assert.deepEqual(f.getSelection(), { id: "custom", source: "library", presentation: "completed-detail" });
  wide.setCompletedDetailId(null);
  assert.deepEqual(f.getSelection(), { id: "custom", source: "library", presentation: "preview" });
  const compact = f.render(false);
  compact.selectOfficialCatalogQuest(liveQuest("active"));
  assert.equal(catalogDetailId(f.getSelection(), "current-detail"), "active");
  compact.setCurrentDetailOpen(false);
  compact.setCompletedDetailId("active");
  assert.equal(catalogDetailId(f.getSelection(), "completed-detail"), "active");
  compact.setDetailChallengeId(null);
  assert.equal(catalogDetailId(f.getSelection(), "completed-detail"), "active");
});

test("actual deferred deep-link effect consumes once and preserves exact guest, active-account and completed routing", () => {
  const effect = board.body!.statements.find((statement): statement is ts.ExpressionStatement => ts.isExpressionStatement(statement) && statement.getText(ast).startsWith("useEffect(() => {\n    if (!pendingCompletedDetailId && !pendingSideQuestDetailId) return;"));
  assert.ok(effect);
  assert.ok(ts.isCallExpression(effect.expression));
  const callback = effect.expression.arguments[0];
  assert.ok(ts.isArrowFunction(callback) && ts.isBlock(callback.body));
  const execute = new Function("pendingCompletedDetailId", "pendingSideQuestDetailId", "activeId", "signedIn", "setDetailChallengeId", "setCurrentDetailOpen", "setCompletedDetailId", "onConsumePendingQuestOpen", "setTimeout", "clearTimeout", callback.body.getText(ast));
  for (const [completed, pending, account, detail] of [[null, "active", null, "official-detail"], [null, "active", {}, "current-detail"], ["completed", "active", {}, "completed-detail"], [null, "other", {}, "official-detail"]] as const) {
    for (const split of [true, false]) {
      const f = fixture({ signedIn: account, activeId: "active" });
      const h = f.render(split);
      let consumed = 0;
      let deferred: (() => void) | null = null;
      const cleanup = execute(completed, pending, "active", account, h.setDetailChallengeId, h.setCurrentDetailOpen, h.setCompletedDetailId, () => { consumed += 1; }, (fn: () => void) => { deferred = fn; return 1; }, () => { deferred = null; });
      assert.equal(consumed, 0);
      assert.equal(f.getSelection(), null);
      assert.ok(deferred);
      (deferred as () => void)();
      assert.equal(consumed, 1);
      assert.equal(f.getSelection()?.presentation, detail);
      assert.equal(f.getSelection()?.id, completed ?? pending);
      cleanup();
      assert.equal(deferred, null);
    }
  }
});

test("render owns one instance of each established detail form, with no width gate on modal visibility or API calls in the preview", () => {
  const source = board.getText(ast);
  assert.equal(source.match(/<SelectedQuestDetailCard\b/g)?.length, 1);
  assert.equal(source.match(/<CurrentSideQuestDetailModal\b/g)?.length, 1);
  assert.equal(source.match(/<CustomSideQuestDetailModal\b/g)?.length, 1);
  assert.equal(source.match(/<CompletedQuestProofCard\b/g)?.length, 1);
  assert.match(source, /<Modal visible=\{Boolean\(detailChallenge\)\}/);
  assert.match(source, /visible=\{currentDetailOpen\}/);
  assert.match(source, /visible=\{Boolean\(customDetailDraft\)\}/);
  assert.match(source, /<Modal visible=\{Boolean\(completedQuestRecord && completedDetailChallenge\)\}/);
  assert.match(source, /<Modal visible=\{customCreateOpen\}/);
  assert.match(source, /onLayout=.*event/);
  assert.match(source, /contentWidth: Math\.min\(catalogLayout\.width, Math\.max\(0, windowWidth - catalogInsets\.left - catalogInsets\.right - MOBILE_CONTENT_HORIZONTAL_PADDING \* 2\)\)/);
  const formTags = new Set(["SelectedQuestDetailCard", "CurrentSideQuestDetailModal", "CustomSideQuestDetailModal", "CompletedQuestProofCard", "Modal"]);
  function walk(node: ts.Node) {
    if ((ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) && formTags.has(node.tagName.getText(ast))) {
      for (let ancestor = node.parent; ancestor && ancestor !== board; ancestor = ancestor.parent) {
        if (ts.isConditionalExpression(ancestor)) assert.doesNotMatch(ancestor.condition.getText(ast), /splitCatalog|compactPreviewVisible/, "detail forms must not move or remount at a viewport breakpoint");
      }
    }
    ts.forEachChild(node, walk);
  }
  walk(board);
  const previewSource = preview.getText(ast);
  assert.doesNotMatch(previewSource, /useState|useEffect|<Modal|<TextInput|runMobile|fetchMobile|saveMobile|onAccountUpdated/);
  assert.equal(previewSource.match(/<Pressable\b/g)?.length, 1);
  assert.match(previewSource, /accessibilityRole="header" style=\{compactStyles.catalogPreviewTitle\}/);
  assert.match(previewSource, /accessibilityRole="header" style=\{compactStyles.catalogPreviewHeading\}/);
  assert.match(previewSource, /onPress=\{onOpen\}/);
});

test("the same preview remains in place on fold, with an explicit Back and a mounted but inaccessible catalog list", () => {
  const source = board.getText(ast);
  assert.match(source, /compactPreviewVisible = shouldShowCompactCatalogPreview\(splitCatalog, catalogSelection, previewOfficial\?\.id \?\? previewCustom\?\.id \?\? null\)/);
  assert.match(source, /\{splitCatalog \|\| compactPreviewVisible \? \(/);
  assert.match(source, /style=\{\[splitCatalog \? \[compactStyles\.catalogListColumn, \{ width: catalogPaneLayout\.listWidth \}\] : undefined, compactPreviewVisible && compactStyles\.catalogListHidden\]\}/);
  assert.match(source, /accessibilityElementsHidden=\{compactPreviewVisible\}/);
  assert.match(source, /importantForAccessibility=\{compactPreviewVisible \? "no-hide-descendants" : "auto"\}/);
  assert.match(app, /catalogListHidden: \{ display: "none" \}/);
  assert.match(source, /<Pressable accessibilityRole="button" accessibilityLabel="Back to catalog"[^>]*onPress=\{\(\) => setCatalogSelection\(dismissCatalogPreview\)\}>/);
  assert.equal(source.match(/<QuestCatalogPreview\b/g)?.length, 2, "one shared official/custom preview branch, not duplicated by viewport");
});
