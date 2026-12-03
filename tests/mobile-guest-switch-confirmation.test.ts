import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { createGuestSoloStore } from "../apps/mobile/src/guest/guestSolo";

const source = ts.createSourceFile("GuestSoloUI.tsx", readFileSync(new URL("../apps/mobile/src/guest/GuestSoloUI.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const card = source.statements.find((statement): statement is ts.FunctionDeclaration => ts.isFunctionDeclaration(statement) && statement.name?.text === "GuestOfficialSoloCard");
assert.ok(card?.body);
const cardFunctions = card.body.statements.filter((statement): statement is ts.FunctionDeclaration => ts.isFunctionDeclaration(statement));
const action = cardFunctions.find((statement) => statement.name?.text === "action");
assert.ok(action);
const startLocalQuest = cardFunctions.find((statement) => statement.name?.text === "startLocalQuest");
const handlers: string[] = [];
function collectStartButton(node: ts.Node) {
  if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(source) === "Button" && node.getText(source).includes("Start Solo without an account")) {
    const handler = node.attributes.properties.find((property): property is ts.JsxAttribute => ts.isJsxAttribute(property) && property.name.getText(source) === "onPress");
    assert.ok(handler?.initializer && ts.isJsxExpression(handler.initializer) && handler.initializer.expression);
    handlers.push(handler.initializer.expression.getText(source));
  }
  ts.forEachChild(node, collectStartButton);
}
collectStartButton(card.body);
assert.equal(handlers.length, 1);
const compiled = ts.transpileModule(`${action.getText(source)}\n${startLocalQuest?.getText(source) ?? ""}\nconst press = ${handlers[0]};`, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
const createPress = new Function("mount", "busy", "ready", "error", "store", "challenge", "provider", "username", "game", "setBusy", "setFailure", "checkPublicProof", "Alert", `${compiled}\nreturn press;`);

const challengeIds = ["finish-any-game", "no-castle-club", "knights-before-coffee"];
const clock = () => new Date("2026-11-13T12:00:00Z");
const verdict = { status: "passed" as const, summary: "Completed earlier quest", gameId: "fixture-old", startedGameAt: "2026-11-13T12:00:01Z" };

async function fixture() {
  const disk = new Map<string, string>();
  const storage = { getItem: async (key: string) => disk.get(key) ?? null, setItem: async (key: string, value: string) => { disk.set(key, value); } };
  const store = createGuestSoloStore(storage, challengeIds, clock);
  await store.load();
  const alerts: Array<{ title: string; message: string; buttons: Array<{ text: string; style?: string; onPress?: () => void }> }> = [];
  const failures: string[] = [];
  const pending: Promise<void>[] = [];
  const mount = { current: true };
  const press = createPress(
    mount, false, true, null,
    { ...store, start(...args: Parameters<typeof store.start>) { const operation = store.start(...args); pending.push(operation.catch(() => undefined)); return operation; } },
    { id: "no-castle-club" }, "lichess", "guest-player", "", () => {},
    (failure: string | null) => { if (failure) failures.push(failure); }, () => assert.fail("No proof request is allowed"),
    { alert(title: string, message: string, buttons: typeof alerts[number]["buttons"]) { alerts.push({ title, message, buttons }); } },
  ) as () => void;
  async function settle() {
    await Promise.all(pending);
    for (let index = 0; index < 5; index += 1) await Promise.resolve();
  }
  return { store, storage, press, settle, alerts, failures, mount };
}

test("starting another guest quest requires consent before replacing an unfinished run and receipt", async () => {
  const h = await fixture();
  await h.store.start("knights-before-coffee", "lichess", "guest-player");
  await h.store.check(async () => verdict);
  await h.store.start("finish-any-game", "lichess", "guest-player");
  await h.store.check(async () => ({ status: "failed", summary: "Latest proof failed", gameId: "fixture-failed" }));
  const before = h.store.snapshot();

  h.press();
  await h.settle();
  assert.equal(h.alerts.length, 1);
  assert.match(h.alerts[0].title, /Switch active local Side Quest/i);
  assert.match(h.alerts[0].message, /replaces your current unfinished local run and clears its latest proof result/i);
  assert.deepEqual(h.store.snapshot(), before);
  h.alerts[0].buttons.find((button) => button.style === "cancel")?.onPress?.();
  await h.settle();
  assert.deepEqual(h.store.snapshot(), before);

  h.press();
  h.alerts[1].buttons.find((button) => button.style === "destructive")?.onPress?.();
  await h.settle();
  const restored = createGuestSoloStore(h.storage, challengeIds, clock);
  await restored.load();
  assert.equal(restored.snapshot().active?.challengeId, "no-castle-club");
  assert.equal(restored.snapshot().receipt, null);
  assert.deepEqual(restored.snapshot().completed, before.completed);
});

test("first starts and switches from a completed guest run remain direct", async () => {
  const fresh = await fixture();
  fresh.press();
  await fresh.settle();
  assert.equal(fresh.alerts.length, 0);
  assert.equal(fresh.store.snapshot().active?.challengeId, "no-castle-club");

  const completed = await fixture();
  await completed.store.start("finish-any-game", "lichess", "guest-player");
  await completed.store.check(async () => verdict);
  completed.press();
  await completed.settle();
  assert.equal(completed.alerts.length, 0);
  assert.equal(completed.store.snapshot().active?.challengeId, "no-castle-club");
  assert.deepEqual(completed.store.snapshot().completed["finish-any-game"], verdict);
});

test("an obsolete or unmounted native confirmation cannot replace a different local run", async () => {
  const h = await fixture();
  await h.store.start("finish-any-game", "lichess", "guest-player");
  h.press();
  assert.equal(h.alerts.length, 1);
  await h.store.start("knights-before-coffee", "lichess", "guest-player");
  const replacement = h.store.snapshot();
  h.alerts[0].buttons.find((button) => button.style === "destructive")?.onPress?.();
  await h.settle();
  assert.deepEqual(h.store.snapshot(), replacement);
  assert.match(h.failures.at(-1) ?? "", /active local Side Quest changed/i);

  h.press();
  h.mount.current = false;
  h.alerts.at(-1)?.buttons.find((button) => button.style === "destructive")?.onPress?.();
  await h.settle();
  assert.deepEqual(h.store.snapshot(), replacement);
});
