import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = ts.createSourceFile("App.tsx", readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const dashboard = source.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === "QuestBoardDashboard");
assert.ok(dashboard?.body);
const showDiscover = dashboard.body.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === "showCommunityDiscover");
assert.ok(showDiscover);
const controls: Record<string, string> = {};
function collectControls(node: ts.Node) {
  if (ts.isJsxOpeningElement(node) && node.tagName.getText(source) === "Pressable") {
    const attributes = node.attributes.properties.filter(ts.isJsxAttribute);
    const label = attributes.find((attribute) => attribute.name.getText(source) === "accessibilityLabel")?.initializer?.getText(source);
    const isSwitch = attributes.some((attribute) => attribute.name.getText(source) === "style" && attribute.initializer?.getText(source) === "{compactStyles.sideQuestBrandTabSwitchButton}");
    const controlName = label === '"Show Community Side Quests"' ? "community" : label === '"Show Official Side Quests"' ? "official" : isSwitch ? "switch" : null;
    if (controlName) {
      const onPress = attributes.find((attribute) => attribute.name.getText(source) === "onPress")?.initializer;
      assert.ok(onPress && ts.isJsxExpression(onPress) && onPress.expression);
      controls[controlName] = onPress.expression.getText(source);
    }
  }
  ts.forEachChild(node, collectControls);
}
collectControls(dashboard);
assert.deepEqual(Object.keys(controls).sort(), ["community", "official", "switch"]);

type State = { tab: "community" | "official"; view: "mine" | "discover"; search: string; creator: string | null };
function fixture(initial: State) {
  const state = { ...initial };
  function press(control: keyof typeof controls) {
    const compiled = ts.transpileModule(`${showDiscover!.getText(source)}\n(${controls[control]})();`, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
    new Function("sideQuestCatalogTab", "communityView", "setSideQuestCatalogTab", "setCommunityView", "setCommunitySearch", "setCommunityCreatorFilter", compiled)(
      state.tab, state.view, (tab: State["tab"]) => { state.tab = tab; }, (view: State["view"]) => { state.view = view; }, (search: string) => { state.search = search; }, (creator: string | null) => { state.creator = creator; },
    );
  }
  return { state, press };
}

test("the public Community catalog can be opened directly from the private Library", () => {
  const { state, press } = fixture({ tab: "community", view: "mine", search: "Private draft", creator: null });
  press("community");
  assert.deepEqual(state, { tab: "community", view: "discover", search: "", creator: null });
});

test("both Community navigation controls recover public discovery after visiting Official from the Library", () => {
  for (const control of ["community", "switch"] as const) {
    const { state, press } = fixture({ tab: "community", view: "mine", search: "Private draft", creator: null });
    press("official");
    assert.equal(state.tab, "official");
    press(control);
    assert.deepEqual(state, { tab: "community", view: "discover", search: "", creator: null });
  }
});

test("switching between public catalogs does not discard an existing public discovery search or creator shelf", () => {
  const initial: State = { tab: "community", view: "discover", search: "Knight", creator: "Fixture creator" };
  const { state, press } = fixture(initial);
  press("switch");
  assert.equal(state.tab, "official");
  press("community");
  assert.deepEqual(state, initial);
});
