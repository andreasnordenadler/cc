import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { confirmedMobileCustomBuilderSave, MOBILE_CUSTOM_BUILDER_UNCONFIRMED } from "../apps/mobile/src/custom/mobileCustomBuilderSave";
import { handleCustomQuestCreateRequest } from "../src/lib/custom-quest-create-route";

const source = readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
const ast = ts.createSourceFile("App.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function namedFunction(statements: readonly ts.Statement[], name: string) {
  const fn = statements.find((statement): statement is ts.FunctionDeclaration => ts.isFunctionDeclaration(statement) && statement.name?.text === name);
  assert.ok(fn?.body, name);
  return fn;
}
const board = namedFunction(ast.statements, "QuestBoardDashboard");
const handlers = ["saveCustomDraft", "closeCustomBuilder", "leaveCustomBuilder", "dismissCustomBuilder"].map((name) => namedFunction(board.body!.statements, name).getText(ast));
const compiled = ts.transpileModule([namedFunction(ast.statements, "useCustomBuilderField").getText(ast), ...handlers].join("\n"), { compilerOptions: { target: ts.ScriptTarget.ESNext } }).outputText;
type Submitted = { id?: string; title: string; summary: string; config: string; lifecycle: "draft" | "published"; visibility: "private" | "public" };
type Deferred = { resolve(value: unknown): void; reject(error: Error): void };

// Execute the actual active native save, dismissal and field functions with
// inert request promises; no Expo device, account, or live transport needed.
function fixture(editingId: string | null = null, signedIn = true) {
  const requests: Submitted[] = [];
  const deferred: Deferred[] = [];
  const alerts: string[][] = [];
  let open = true;
  let pending = false;
  let refreshFailure = false;
  let refreshes = 0;
  let localDrafts: unknown[] = [];
  const config = JSON.stringify({ version: 2, logic: "all", blocks: [{ type: "gameResult", result: "win" }] });
  const customSavePhase = { current: "idle" };
  // Synchronous useState fixture is sufficient for the actual field guard.
  let fieldValue: unknown;
  const useState = (initial: unknown) => {
    fieldValue = initial;
    return [initial, (value: unknown) => { fieldValue = typeof value === "function" ? value(fieldValue) : value; }];
  };
  const dependencies = {
    useState, customSavePhase, confirmedMobileCustomBuilderSave, MOBILE_CUSTOM_BUILDER_UNCONFIRMED,
    getCustomRequirementsIncludingOpenCondition: () => [{ id: "fixture-rule", result: "win" }],
    buildCustomRuleSetSummary: () => "Win a game", buildCustomPieceRuleConfig: () => config, getCustomCoatPreviewUrl: () => null,
    authBridge: { isSignedIn: signedIn, getSessionToken: async () => "fixture-only" },
    saveMobileCustomSideQuest: async (request: Submitted) => {
      requests.push(request);
      return new Promise((resolve, reject) => deferred.push({ resolve, reject }));
    },
    onAccountUpdated: async () => { refreshes++; if (refreshFailure) throw new Error("fixture refresh failed"); return null; },
    Alert: { alert: (...args: string[]) => alerts.push(args) },
    setCustomCreateOpen: (next: boolean) => { open = next; }, setCustomSavePending: (next: boolean) => { pending = next; },
    setCustomEditingQuestId: () => undefined, hasUnsavedCustomBuilderWork: () => true,
    setCustomDrafts: (updater: (current: unknown[]) => unknown[]) => { localDrafts = updater(localDrafts); }, customRequirementIdCounter: { current: 0 },
    applyCustomConditionState: () => undefined, customConditionStateRef: { current: {} },
  };
  const instantiate = new Function("deps", "editingId", `const { ${Object.keys(dependencies).join(", ")} } = deps;
    let customQuestName = "  My   Edited Quest  ";
    const customRuleLogic = "all", customPublishVisibility = "public", customEditingQuestId = editingId;
    ${compiled}
    const [, changeField] = useCustomBuilderField("Original field", customSavePhase);
    return { saveCustomDraft, closeCustomBuilder, leaveCustomBuilder, dismissCustomBuilder, changeField };`);
  const handler = instantiate(dependencies, editingId) as {
    saveCustomDraft(lifecycle: "draft" | "published"): Promise<void>;
    closeCustomBuilder(): void; leaveCustomBuilder(next: () => void): void; dismissCustomBuilder(): void;
    changeField(value: string): void;
  };
  return { handler, requests, deferred, alerts, config, customSavePhase, localDrafts: () => localDrafts, state: () => ({ open, pending, refreshes, fieldValue }), failRefresh: () => { refreshFailure = true; } };
}

function ack(request: Submitted, id = request.id ?? "custom-fixture-1") {
  return { apiVersion: 1, authenticated: true, ok: true, action: "save", customQuest: { id, title: "My Edited Quest", summary: request.summary, config: request.config, lifecycle: request.lifecycle, visibility: request.visibility } };
}

test("active native builder blocks pending duplicate saves, stale field events and all dismissal routes", async () => {
  const f = fixture();
  const run = f.handler.saveCustomDraft("published");
  assert.equal(f.state().pending, true);
  await f.handler.saveCustomDraft("draft");
  assert.equal(f.requests.length, 1);
  assert.equal(f.requests[0].visibility, "public");
  f.handler.changeField("Queued unwanted edit");
  f.handler.closeCustomBuilder();
  f.handler.dismissCustomBuilder();
  f.handler.leaveCustomBuilder(() => assert.fail("pending navigation"));
  assert.deepEqual(f.state(), { open: true, pending: true, refreshes: 0, fieldValue: "Original field" });
  assert.equal(f.alerts.length, 0);
  f.deferred[0].resolve(ack(f.requests[0]));
  await run;
  assert.deepEqual(f.state(), { open: false, pending: false, refreshes: 1, fieldValue: "Original field" });
  assert.equal(f.alerts[0][0], "Community Side Quest published");
  await f.handler.saveCustomDraft("published");
  assert.equal(f.requests.length, 1, "A stale event cannot save again after acknowledgement.");
});

test("refused native save unlocks the unchanged draft without refreshing or replaying", async () => {
  const f = fixture("custom-existing");
  const original = f.handler.saveCustomDraft("draft");
  await Promise.resolve();
  f.deferred[0].reject(new Error("fixture refusal"));
  await original;
  assert.equal(f.state().open, true);
  assert.equal(f.state().pending, false);
  assert.equal(f.state().refreshes, 0);
  assert.equal(f.requests[0].id, "custom-existing");
  assert.equal(f.requests[0].visibility, "private");
  assert.match(f.alerts[0][1], /Your draft is still here/);
  f.handler.changeField("Later edit");
  assert.equal(f.state().fieldValue, "Later edit");
  const retry = f.handler.saveCustomDraft("draft");
  await Promise.resolve();
  assert.deepEqual(f.requests[0], f.requests[1]);
  f.deferred[1].resolve(ack(f.requests[1]));
  await retry;
  assert.equal(f.state().open, false);
});

test("the active signed-out builder's original synchronous local save also ignores repeat callbacks", async () => {
  const f = fixture(null, false);
  await Promise.all([f.handler.saveCustomDraft("draft"), f.handler.saveCustomDraft("draft")]);
  assert.equal(f.localDrafts().length, 1);
  assert.equal(f.state().open, false);
  assert.equal(f.alerts[0][0], "Draft saved locally");
  assert.equal(f.requests.length, 0);
});

test("wrong or missing exact native acknowledgement keeps the submitted draft", async () => {
  for (const result of [null, { ok: true }, { apiVersion: 1, authenticated: true, ok: false }, "wrong-target"]) {
    const f = fixture("custom-existing");
    const run = f.handler.saveCustomDraft("published");
    await Promise.resolve();
    f.deferred[0].resolve(result === "wrong-target" ? ack(f.requests[0], "custom-other") : result);
    await run;
    assert.equal(f.state().open, true);
    assert.equal(f.state().pending, false);
    assert.equal(f.state().refreshes, 0);
    assert.equal(f.requests.length, 1);
    assert.equal(f.alerts[0][0], "Save not confirmed");
  }
});

test("confirmed native save stays successful even when the subsequent account read throws", async () => {
  const f = fixture();
  f.failRefresh();
  const run = f.handler.saveCustomDraft("draft");
  await Promise.resolve();
  f.deferred[0].resolve(ack(f.requests[0]));
  await run;
  assert.equal(f.state().open, false);
  assert.equal(f.state().pending, false);
  assert.equal(f.state().refreshes, 1);
  assert.equal(f.alerts[0][0], "Custom Side Quest draft saved");
  assert.match(f.alerts[0][1], /library may need another refresh/);
  await f.handler.saveCustomDraft("draft");
  assert.equal(f.requests.length, 1);
});

test("native acknowledgement validator accepts the actual route's inert success response, rejects wrong action and fields", async () => {
  const f = fixture();
  const payload = { title: "  My   Edited Quest  ", summary: "Win a game", config: f.config, lifecycle: "published" as const, visibility: "public" as const };
  const response = await handleCustomQuestCreateRequest(new Request("https://sqc.test/api/mobile/custom-quests", { method: "POST", body: JSON.stringify(payload) }), {
    getAuthenticatedUserId: async () => "fixture-user", getMetadata: async () => ({ publicMetadata: {}, privateMetadata: {} }),
    saveCustomQuests: async (_id, quests) => quests, chooseBadge: () => "/fixture.png", makeId: () => "custom-actual-fixture", logPersistenceError: () => assert.fail("unexpected persistence error"),
  });
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(confirmedMobileCustomBuilderSave(result, { ...payload, id: null }), "custom-actual-fixture");
  assert.equal(confirmedMobileCustomBuilderSave({ ...result, action: "delete" }, { ...payload, id: null }), null);
  assert.equal(confirmedMobileCustomBuilderSave(result, { ...payload, id: "custom-wrong" }), null);
  assert.equal(confirmedMobileCustomBuilderSave(result, { ...payload, id: null, visibility: "private" }), null);
  assert.equal(confirmedMobileCustomBuilderSave(result, { ...payload, id: null, title: "Different name" }), null);
  assert.equal(confirmedMobileCustomBuilderSave(result, { ...payload, id: null, config: "{}" }), null);
});

test("actual active native builder replaces all interactive form controls while pending, including menu and Close", () => {
  const active = board.getText(ast);
  assert.match(active, /\{signedIn && !customSavePending \? \(\s*<GlobalHamburgerMenu/);
  assert.match(active, /accessibilityLabel="Close custom Side Quest builder" disabled=\{customSavePending\}/);
  const pendingBranch = active.slice(active.indexOf("{customSavePending ? ("), active.indexOf("</ScrollHintedScrollView>}", active.indexOf("{customSavePending ? (")));
  assert.match(pendingBranch, /accessibilityState=\{\{ busy: true \}\}/);
  assert.match(pendingBranch, /\) : <ScrollHintedScrollView/);
  assert.match(pendingBranch, /accessibilityLabel="Save custom Side Quest draft"/);
  assert.match(pendingBranch, /accessibilityLabel="Side Quest name"/);
  assert.doesNotMatch(pendingBranch.split(") : <ScrollHintedScrollView")[0], /<(?:Pressable|TextInput)/);
});
