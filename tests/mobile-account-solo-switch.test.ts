import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { createAccountSoloStartConfirmation, type AccountSoloStartSelection } from "../apps/mobile/src/account/accountSoloStartConfirmation";
import type { MobileAccountState } from "../apps/mobile/src/types/sqc";

const target = "custom-new";
const startedAt = "2026-12-04T20:00:00.000Z";
const previous = { targetId: target, activeId: "unfinished-previous", activeStartedAt: startedAt };
type Controller = ReturnType<typeof createAccountSoloStartConfirmation>;
type Confirmation = Parameters<Parameters<Controller["request"]>[2]>[0];

function fixture(initial: AccountSoloStartSelection = previous) {
  const controller = createAccountSoloStartConfirmation();
  controller.select(initial);
  const prompts: Confirmation[] = [];
  let requests = 0;
  function request(selection = initial, operation?: () => Promise<void>) {
    return controller.request(selection, async () => { requests++; await operation?.(); }, (prompt) => prompts.push(prompt));
  }
  return { controller, prompts, request, get requests() { return requests; } };
}

test("account replacement requires deliberate confirmation; cancel and duplicate callbacks never start a quest", async () => {
  const h = fixture();
  await h.request();
  await h.request();
  assert.equal(h.prompts.length, 1);
  assert.equal(h.requests, 0);
  h.prompts[0].cancel();
  await h.prompts[0].confirm();
  assert.equal(h.requests, 0);
  await h.request();
  let release!: () => void;
  const pending = new Promise<void>((complete) => { release = complete; });
  h.prompts[1].cancel();
  await h.request(previous, () => pending);
  const run = h.prompts[2].confirm();
  await h.prompts[2].confirm();
  await h.request();
  assert.equal(h.requests, 1);
  assert.equal(h.prompts.length, 3);
  release();
  await run;
  await h.prompts[2].confirm();
  assert.equal(h.requests, 1);
});

test("first available account quest starts directly once during its pending send; already-active target cannot start", async () => {
  const first = { ...previous, activeId: null, activeStartedAt: null };
  const h = fixture(first);
  let release!: () => void;
  const pending = new Promise<void>((complete) => { release = complete; });
  const run = h.request(first, () => pending);
  await h.request(first);
  assert.equal(h.prompts.length, 0);
  assert.equal(h.requests, 1);
  release();
  await run;
  const active = { ...previous, activeId: target };
  h.controller.select(active);
  await h.request(active);
  assert.equal(h.requests, 1);
  assert.equal(h.prompts.length, 0);
});

test("native alert is bound to the exact selected target, active quest, active start time and session", async () => {
  for (const updated of [{ ...previous, targetId: "other-target" }, { ...previous, activeId: "other-active" }, { ...previous, activeStartedAt: "2026-12-04T20:01:00.000Z" }, { ...previous, isSessionCurrent: () => true }]) {
    const h = fixture();
    await h.request();
    h.controller.select(updated);
    await h.prompts[0].confirm();
    await h.request(previous);
    assert.equal(h.requests, 0);
    assert.equal(h.prompts.length, 1);
    await h.request(updated);
    h.prompts[0].cancel(); // old native dismissal cannot cancel new alert
    await h.prompts[1].confirm();
    assert.equal(h.requests, 1);
  }
  let liveSession = true;
  const h = fixture({ ...previous, isSessionCurrent: () => liveSession });
  await h.request();
  liveSession = false;
  await h.prompts[0].confirm();
  await h.request();
  assert.equal(h.requests, 0);
  assert.equal(h.prompts.length, 1);
});

test("closing/reopening the same detail and stale dismissal cannot revive the old native confirmation", async () => {
  const h = fixture();
  await h.request();
  h.controller.close();
  await h.prompts[0].confirm();
  h.controller.select(previous);
  await h.request();
  await h.prompts[0].confirm();
  h.prompts[0].cancel();
  assert.equal(h.requests, 0);
  await h.prompts[1].confirm();
  assert.equal(h.requests, 1);
});

// Test actual native UI hook and actual bound press handlers with inert Alert,
// effect, and request fixtures: no React Native runtime, network or device.
const source = ts.createSourceFile("App.tsx", readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function declaration(name: string) {
  const result = source.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(result?.body);
  return result;
}
function nestedHandler(component: string, handler: string) {
  const result = declaration(component).body!.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === handler);
  assert.ok(result);
  return result.getText(source);
}
function compile(code: string) { return ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText; }
const createHook = new Function("useMemo", "useLayoutEffect", "createAccountSoloStartConfirmation", "Alert", `${compile(declaration("useAccountSoloStartConfirmation").getText(source))}\nreturn useAccountSoloStartConfirmation;`);
type Button = { text: string; style: string; onPress?: () => void };
type AlertRecord = { title: string; message: string; buttons: Button[]; options: { cancelable: boolean; onDismiss: () => void } };
type Hook = (targetId: string|null, activeQuest: MobileAccountState["activeQuest"], eligible: boolean, sessionCurrent?: () => boolean) => { request: (start: () => Promise<void>) => Promise<void>|undefined; close: () => void };
function nativeHookFixture() {
  const alerts: AlertRecord[] = [];
  const controller = createAccountSoloStartConfirmation();
  let cleanup: (() => void)|undefined;
  let deps: unknown[]|undefined;
  const useLayoutEffect = (effect: () => () => void, next: unknown[]) => {
    if (deps && next.every((value, index) => Object.is(value, deps![index]))) return;
    cleanup?.(); cleanup = effect(); deps = next;
  };
  const hook = createHook(() => controller, useLayoutEffect, createAccountSoloStartConfirmation, { alert: (title: string, message: string, buttons: Button[], options: AlertRecord["options"]) => alerts.push({ title, message, buttons, options }) }) as Hook;
  return { alerts, hook, unmount: () => cleanup?.() };
}

function pressHandler(component: string, label: string) {
  const found: ts.Expression[] = [];
  function walk(node: ts.Node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const attributes = node.attributes.properties.filter(ts.isJsxAttribute);
      if (attributes.some(item => item.name.getText(source) === "accessibilityLabel" && item.initializer && ts.isStringLiteral(item.initializer) && item.initializer.text === label)) {
        const prop = attributes.find(item => item.name.getText(source) === "onPress");
        if (prop?.initializer && ts.isJsxExpression(prop.initializer) && prop.initializer.expression) found.push(prop.initializer.expression);
      }
    }
    ts.forEachChild(node, walk);
  }
  walk(declaration(component));
  assert.equal(found.length, 1);
  return compile(`const press = ${found[0].getText(source)};`);
}

const activeQuest = { id: previous.activeId, startedAt, completed: false } as NonNullable<MobileAccountState["activeQuest"]>;
const authBridge = { isSignedIn: true, getSessionToken: async () => null };
const noop = () => undefined;
const actionState = { busy: false };
const customPress = new Function("startConfirmation", "busy", "canStart", "handleStart", `${pressHandler("CustomSideQuestDetailModal", "Pick custom Side Quest")}\nreturn press;`);
const officialPress = new Function("startConfirmation", "actionState", "runAction", `${pressHandler("AccountQuestDetailCard", "Start this Side Quest")}\nreturn press;`);
const customStart = new Function("authBridge", "Alert", "runMobileQuestAction", "onAccountUpdated", "onSelectTab", `${compile(nestedHandler("QuestBoardDashboard", "startCustomSideQuest"))}\nreturn startCustomSideQuest;`);
const customHandler = new Function("quest", "busy", "active", "completed", "canStart", "setBusy", "onStart", `${compile(nestedHandler("CustomSideQuestDetailModal", "handleStart"))}\nreturn handleStart;`);
const officialHandler = new Function("authenticated", "authBridge", "proofGameReference", "setActionState", "runMobileQuestAction", "challenge", "account", "onAccountUpdated", "onSelectTab", "resolveMobileSoloProofFeedback", "getCheckActionMessage", `${compile(declaration("normalizeProofGameReference").getText(source)+"\n"+nestedHandler("AccountQuestDetailCard", "runAction"))}\nreturn runAction;`);

test("actual native Community and official start controls show one Cancel/Switch prompt before dispatching their existing action", async () => {
  for (const kind of ["community", "official"] as const) {
    const h = nativeHookFixture();
    const id = kind === "community" ? target : "official-new";
    const confirmation = h.hook(id, activeQuest, true);
    const requests: { action: string; challengeId: string }[] = [];
    const mutation = async (request: { action: string; challengeId: string }) => { requests.push(request); return { message: "fixture" }; };
    const start = kind === "community"
      ? customHandler({ id }, false, false, false, true, noop, customStart(authBridge, { alert: () => assert.fail("unexpected error alert") }, mutation, noop, noop))
      : officialHandler(true, authBridge, "", noop, mutation, { id }, { activeQuest }, noop, noop, noop, noop);
    const press = kind === "community" ? customPress(confirmation, false, true, start) : officialPress(confirmation, actionState, start);
    press(); press();
    assert.equal(h.alerts.length, 1);
    assert.equal(requests.length, 0);
    const dialog = h.alerts[0];
    assert.match(dialog.title, /Replace your current Side Quest/);
    assert.deepEqual(dialog.buttons.map(({ text, style }) => [text, style]), [["Keep current Side Quest", "cancel"], ["Switch Side Quest", "destructive"]]);
    assert.equal(dialog.options.cancelable, true);
    dialog.options.onDismiss(); dialog.buttons[1].onPress?.();
    assert.equal(requests.length, 0);
    press(); h.alerts[1].buttons[1].onPress?.(); h.alerts[1].buttons[1].onPress?.();
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.deepEqual(requests.map(({ action, challengeId }) => ({ action, challengeId })), [{ action: "start", challengeId: id }]);
  }
});

test("actual hook skips a completed prior run, keeps inactive/guest-ineligible paths closed, and invalidates on visibility or unmount", async () => {
  const h = nativeHookFixture();
  let requests = 0;
  const start = async () => { requests++; };
  await h.hook(target, { ...activeQuest, completed: true }, true).request(start);
  assert.equal(requests, 1);
  assert.equal(h.alerts.length, 0);
  await h.hook(target, activeQuest, false).request(start);
  assert.equal(requests, 1);
  h.hook(target, activeQuest, true).request(start);
  h.hook(target, activeQuest, false);
  h.alerts[0].buttons[1].onPress?.();
  assert.equal(requests, 1);
  h.hook(target, activeQuest, true).request(start);
  h.unmount();
  h.alerts[1].buttons[1].onPress?.();
  assert.equal(requests, 1);
  assert.match(declaration("QuestBoardDashboard").getText(source), /accountActiveQuest=\{signedIn\?\.activeQuest \?\? null\}/);
  assert.match(declaration("SideQuestsScreen").getText(source), /accountActiveQuest=\{signedInAccount\?\.activeQuest \?\? null\}/);
  assert.match(declaration("AccountQuestDetailCard").getText(source), /authenticated && authBridge\.isSignedIn && !completed && !activeQuest/);
  assert.match(declaration("CustomSideQuestDetailModal").getText(source), /visible && signedIn && Boolean\(quest\) && !active && !completed && canStart/);
  assert.match(declaration("SelectedQuestDetailCard").getText(source), /soloMode === "guest"\) return <GuestOfficialSoloCard/);
});
