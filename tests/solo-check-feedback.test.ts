import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFile } from "node:fs/promises";
import ts from "typescript";

import { SoloCheckFeedback } from "../src/components/solo-check-feedback";
import { createRecoverableSoloCheckAction, runSoloCheckAction, type SoloCheckActionResult } from "../src/lib/solo-check-result";

test("Solo proof refresh returns Android-equivalent success feedback", async () => {
  const result = await runSoloCheckAction(async () => ({
    status: "checked",
    completion: null,
  }));

  assert.deepEqual(result, {
    status: "checked",
    completion: null,
    message: "Side Quest proof checked. Your latest result is shown below.",
    error: null,
  });
  assert.match(
    renderToStaticMarkup(React.createElement(SoloCheckFeedback, { result })),
    /role="status"[^>]*>Side Quest proof checked\. Your latest result is shown below\./,
  );
});

test("Solo proof refresh keeps provider details private and renders an inline alert", async () => {
  const result = await runSoloCheckAction(async () => {
    throw new Error("Clerk metadata write failed for user_123");
  });

  assert.deepEqual(result, {
    status: "error",
    completion: null,
    message: null,
    error: "Could not check this Side Quest. Try again in a moment.",
  });
  const html = renderToStaticMarkup(React.createElement(SoloCheckFeedback, { result }));
  assert.match(html, /role="alert"[^>]*>Could not check this Side Quest\. Try again in a moment\./);
  assert.doesNotMatch(html, /Clerk|user_123/);
});

test("Home and active detail render the same inline result from the production check action", async () => {
  const [actions, homeControl, detailControl, adapter] = await Promise.all([
    readFile(new URL("../src/app/actions.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/components/active-solo-actions.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/official-solo-detail-actions.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/official-solo-check-action.ts", import.meta.url), "utf8"),
  ]);

  assert.match(actions, /return runSoloCheckAction\(runActiveChallengeCheck\)/);
  assert.match(homeControl, /<SoloCheckFeedback result=\{state\}/);
  assert.match(adapter, /createRecoverableSoloCheckAction\(checkActiveChallengeWithResult\)/);
  assert.match(adapter, /return hydrated \? recoverableOfficialCheckAction : checkActiveChallengeWithResult/);
  assert.match(homeControl, /const officialCheckAction = useOfficialSoloCheckAction\(\)/);
  assert.match(detailControl, /const officialCheckAction = useOfficialSoloCheckAction\(\)/);
  assert.match(detailControl, /useActionState\(officialCheckAction/);
  assert.match(detailControl, /<SoloCheckFeedback result=\{state\}/);
  assert.doesNotMatch(detailControl, /action=\{checkActiveChallenge\}/);
});

type CheckAction = Parameters<typeof createRecoverableSoloCheckAction>[0];
const initialState: SoloCheckActionResult = { status: "idle", completion: null, message: null, error: null };

async function selectedCheckAction(surface: "home" | "detail", mode: "official" | "custom", official: CheckAction, custom: CheckAction, hydrated = true): Promise<CheckAction> {
  const adapterSource = ts.createSourceFile("official-solo-check-action.ts", await readFile(new URL("../src/components/official-solo-check-action.ts", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const declarations = adapterSource.statements.filter(ts.isVariableStatement).map((statement) => statement.getText(adapterSource));
  const selector = adapterSource.statements.find((statement): statement is ts.FunctionDeclaration => ts.isFunctionDeclaration(statement) && statement.name?.text === "useOfficialSoloCheckAction");
  assert.ok(selector);
  const createHook = new Function("useSyncExternalStore", "createRecoverableSoloCheckAction", "checkActiveChallengeWithResult", `${declarations.join("\n")}\n${selector.getText(adapterSource).replace(/^export /, "")}\nreturn useOfficialSoloCheckAction;`);
  const useOfficialSoloCheckAction = createHook((_subscribe: () => void, clientSnapshot: () => boolean, serverSnapshot: () => boolean) => {
    assert.equal(clientSnapshot(), true);
    assert.equal(serverSnapshot(), false);
    return hydrated ? clientSnapshot() : serverSnapshot();
  }, createRecoverableSoloCheckAction, official);
  const file = surface === "home" ? "active-solo-actions.tsx" : "official-solo-detail-actions.tsx";
  const source = ts.createSourceFile(file, await readFile(new URL(`../src/components/${file}`, import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let binding = "";
  let selected = "";
  function collect(node: ts.Node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === "officialCheckAction") binding = `const ${node.getText(source)};`;
    if (surface === "home" && ts.isVariableDeclaration(node) && node.name.getText(source) === "checkAction") selected = node.initializer?.getText(source) ?? "";
    if (surface === "detail" && ts.isCallExpression(node) && node.expression.getText(source) === "useActionState") selected = node.arguments[0]?.getText(source) ?? "";
    ts.forEachChild(node, collect);
  }
  collect(source);
  assert.ok(selected, `Expected actual ${surface} proof action`);
  const create = new Function("checkMode", "checkActiveCustomSoloQuestAction", "useOfficialSoloCheckAction", `${binding}\nreturn (${selected});`);
  return create(mode, custom, useOfficialSoloCheckAction) as CheckAction;
}

test("official Home and detail convert a rejected client transport into one recoverable inline alert", async () => {
  for (const surface of ["home", "detail"] as const) {
    let requests = 0;
    const formData = new FormData();
    const action = await selectedCheckAction(surface, "official", async (previous, form) => {
      assert.equal(previous, initialState);
      assert.equal(form, formData);
      requests += 1;
      throw new Error("synthetic transport drop");
    }, async () => assert.fail("must not run the custom action"));
    const result = await action(initialState, formData);
    assert.equal(result.status, "error");
    assert.equal(result.completion, null);
    assert.equal(result.message, null);
    assert.match(result.error ?? "", /Could not confirm the proof check.*refresh this page to see any saved result before checking again/i);
    assert.match(renderToStaticMarkup(React.createElement(SoloCheckFeedback, { result })), /role="alert"[^>]*>Could not confirm the proof check/);
    assert.equal(requests, 1, "a lost acknowledgement must not replay the proof check");
  }
});

test("the official client recovery wrapper preserves acknowledged server outcomes and Home custom action selection", async () => {
  const checked: SoloCheckActionResult = { status: "checked", completion: null, error: null, message: "Latest proof checked." };
  const refused: SoloCheckActionResult = { status: "error", completion: null, message: null, error: "Known server response." };
  const completed: SoloCheckActionResult = { status: "completed", completion: { challengeId: "fixture-one", challengeTitle: "Fixture", badgeName: "Coat", badgeImage: "/badges/fixture.png", unlockCopy: "Completed", accentColor: "#123456" }, message: "Proof ready.", error: null };
  const acknowledgedOutcomes: readonly SoloCheckActionResult[] = [checked, refused, completed];
  for (const surface of ["home", "detail"] as const) {
    for (const response of acknowledgedOutcomes) {
      const action = await selectedCheckAction(surface, "official", async (): Promise<SoloCheckActionResult> => response, async () => assert.fail("must not run custom"));
      assert.equal(await action(initialState, new FormData()), response);
    }
  }
  const custom: CheckAction = async () => checked;
  assert.equal(await selectedCheckAction("home", "custom", async () => assert.fail("must not run official"), custom), custom);
});

test("pre-hydration official forms retain the exact direct Server Action for progressive submission", async () => {
  const official: CheckAction = async () => initialState;
  const custom: CheckAction = async () => assert.fail("must not run custom");
  for (const surface of ["home", "detail"] as const) {
    assert.equal(await selectedCheckAction(surface, "official", official, custom, false), official);
    assert.notEqual(await selectedCheckAction(surface, "official", official, custom, true), official);
  }
});

test("Solo check feedback uses the compact Android inline success and error tones", async () => {
  const css = await readFile(new URL("../src/app/mobile-web.css", import.meta.url), "utf8");

  assert.match(css, /\.sqc-solo-check-feedback\.success\s*\{[^}]*color:\s*#60f0af/);
  assert.match(css, /\.sqc-solo-check-feedback\.error\s*\{[^}]*color:\s*#ff9aa7/);
  assert.match(css, /\.sqc-mobile-web \.sqc-solo-check-feedback\s*\{[^}]*font-size:\s*12px[^}]*font-weight:\s*800/);
});
