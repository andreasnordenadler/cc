import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

async function readMultiplayerRuleQuestModalSource() {
  const source = await readFile(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
  const componentStart = source.indexOf("function JoinedMultiplayerQuestModal");
  const componentEnd = source.indexOf("function MultiplayerLeaderboardRow", componentStart);
  const modalStart = source.indexOf(
    "<Modal visible={Boolean(selectedRuleQuest)}",
    componentStart,
  );
  const modalEnd = source.indexOf("</Modal>", modalStart);

  assert.notEqual(componentStart, -1);
  assert.notEqual(componentEnd, -1);
  assert.ok(modalStart > componentStart && modalStart < componentEnd);
  assert.ok(modalEnd > modalStart && modalEnd < componentEnd);
  return {
    component: source.slice(componentStart, componentEnd),
    modal: source.slice(modalStart, modalEnd + "</Modal>".length),
  };
}

test("native modal focus targets the mounted close button only when it has a node handle", async () => {
  const source = await readFile(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
  assert.match(
    source,
    /function focusModalCloseButton\(target: PressableRef \| null\) \{\s*const nodeHandle = findNodeHandle\(target\);\s*if \(nodeHandle !== null\) AccessibilityInfo\.setAccessibilityFocus\(nodeHandle\);\s*\}/,
  );
});

test("native Multiplayer Side Quest rules modal contains screen-reader navigation", async () => {
  const { modal } = await readMultiplayerRuleQuestModalSource();

  assert.match(
    modal,
    /<SafeAreaView\s+style=\{compactStyles\.detailScreen\}\s+accessibilityViewIsModal(?:\s|>)/,
  );
});

test("accessibility escape closes the native Multiplayer Side Quest rules modal", async () => {
  const { component, modal } = await readMultiplayerRuleQuestModalSource();

  assert.match(
    component,
    /function closeSelectedRuleQuest\(\) \{\s*setSelectedRuleQuestTitle\(null\);\s*\}/,
  );
  assert.match(
    component,
    /const selectedRuleQuestAccessibility = \{\s*dismiss: closeSelectedRuleQuest,/,
  );
  assert.match(
    modal,
    /<Modal\s+visible=\{Boolean\(selectedRuleQuest\)\}[^>]*onRequestClose=\{selectedRuleQuestAccessibility\.dismiss\}[^>]*>/,
  );
  assert.match(
    modal,
    /<SafeAreaView\s+style=\{compactStyles\.detailScreen\}\s+accessibilityViewIsModal\s+onAccessibilityEscape=\{selectedRuleQuestAccessibility\.dismiss\}\s*>/,
  );
  assert.match(
    modal,
    /<Pressable\s+[^>]*accessibilityLabel="Close multiplayer quest rules"[^>]*onPress=\{selectedRuleQuestAccessibility\.dismiss\}[^>]*>/,
  );
});

test("native Multiplayer Side Quest rules modal moves screen-reader focus to its close button", async () => {
  const { component, modal } = await readMultiplayerRuleQuestModalSource();

  assert.match(component, /const selectedRuleQuestCloseButtonRef = useRef<PressableRef>\(null\)/);
  assert.match(
    component,
    /const selectedRuleQuestAccessibility = \{\s*dismiss: closeSelectedRuleQuest,\s*focusInitial: \(\) => focusModalCloseButton\(selectedRuleQuestCloseButtonRef\.current\),\s*\};/,
  );
  assert.match(
    modal,
    /<Modal\s+visible=\{Boolean\(selectedRuleQuest\)\}[^>]*onShow=\{selectedRuleQuestAccessibility\.focusInitial\}[^>]*>/,
  );
  assert.match(
    modal,
    /<Pressable\s+ref=\{selectedRuleQuestCloseButtonRef\}\s+accessibilityRole="button"\s+accessibilityLabel="Close multiplayer quest rules"/,
  );
});

test("native Multiplayer Side Quest rules title exposes a screen-reader heading", async () => {
  const { modal } = await readMultiplayerRuleQuestModalSource();
  const sourceFile = ts.createSourceFile(
    "MultiplayerRuleQuestModal.tsx",
    modal,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const matchingTitles: ts.JsxElement[] = [];

  const inspect = (node: ts.Node) => {
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText(sourceFile) === "Text") {
      const childExpression = node.children.find(ts.isJsxExpression)?.expression;
      const style = node.openingElement.attributes.properties.find(
        (property): property is ts.JsxAttribute => ts.isJsxAttribute(property)
          && property.name.getText(sourceFile) === "style",
      );
      const styleExpression = style?.initializer
        && ts.isJsxExpression(style.initializer)
        && style.initializer.expression;
      const isRuleTitle = childExpression
        && ts.isPropertyAccessExpression(childExpression)
        && ts.isIdentifier(childExpression.expression)
        && childExpression.expression.text === "selectedRuleQuest"
        && childExpression.name.text === "title";
      const isDetailTitleStyle = styleExpression
        && ts.isPropertyAccessExpression(styleExpression)
        && ts.isIdentifier(styleExpression.expression)
        && styleExpression.expression.text === "compactStyles"
        && styleExpression.name.text === "detailTitle";

      if (isRuleTitle && isDetailTitleStyle) matchingTitles.push(node);
    }
    ts.forEachChild(node, inspect);
  };

  inspect(sourceFile);

  assert.equal(matchingTitles.length, 1, "Expected exactly one rendered Multiplayer rules title");
  const role = matchingTitles[0]?.openingElement.attributes.properties.find(
    (property): property is ts.JsxAttribute => ts.isJsxAttribute(property)
      && property.name.getText(sourceFile) === "accessibilityRole",
  );

  assert.ok(role?.initializer && ts.isStringLiteral(role.initializer));
  assert.equal(role.initializer.text, "header");
});
