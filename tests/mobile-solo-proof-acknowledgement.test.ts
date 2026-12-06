import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { resolveMobileSoloProofFeedback } from "../apps/mobile/src/proof/mobileSoloProofFeedback";
import type { MobileAccountResponse, MobileAccountState } from "../apps/mobile/src/types/sqc";

const source = ts.createSourceFile("App.tsx", readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function declaration(name: string) {
  const found = source.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(found?.body);
  return found;
}
function nestedHandler(component: string, handler: string) {
  const found = declaration(component).body!.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === handler);
  assert.ok(found);
  return found.getText(source);
}
function compile(code: string) {
  return ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
}
const formatSource = ["getCheckActionMessage", "isFailedReceipt", "getReceiptFailureText", "isGenericBoardDiagnostic"].map((name) => declaration(name).getText(source)).join("\n");
const formatReceipt = new Function(`${compile(formatSource)}\nreturn getCheckActionMessage;`)() as (receipt: Receipt) => string;

type Receipt = NonNullable<MobileAccountState["latestReceipt"]>;
type Action = "check" | "submit";
type Feedback = { busy: boolean; message: string | null; error: string | null };
const questId = "finish-any-game";
const oldTime = "2026-12-03T11:00:00.000Z";
const newTime = "2026-12-03T12:00:00.000Z";
const passFallback = /Quest completed\. Your proof is saved; refresh your account to view it\./;
const pendingSync = /Proof check acknowledged\. The latest result has not synced to your account yet/;
const unconfirmed = /Could not confirm this proof check\. Refresh your account before checking again/;

function receipt({ id = questId, action = "check", status = "failed", checkedAt = newTime }: { id?: string; action?: Action; status?: string; checkedAt?: string } = {}): Receipt {
  const prefix = `${id}:lichess:`;
  return {
    id: action === "submit" ? `${prefix}submitted:${checkedAt}` : `${prefix}${checkedAt}:0`,
    challengeId: id, provider: "lichess", status, gameId: "fixture1", checkedAt, completedGameAt: null,
    headline: status === "failed" ? "Proof failed" : status === "passed" ? "Proof passed" : "Pending",
    detail: "Fixture game did not meet the condition.", meta: "", proofHref: null, proofImageUrl: null,
  };
}
function account(latestReceipt: Receipt | null) {
  return { authenticated: true, latestReceipt } as MobileAccountResponse;
}
function ack(action: Action = "check", id = questId, completed = true) {
  return {
    apiVersion: 1, authenticated: true, ok: true, action, challengeId: id,
    message: completed ? (action === "check" ? "Quest completed." : "Quest completed from submitted game.") : (action === "check" ? "Latest-game check done." : "Submitted game checked."),
  };
}
const previous = receipt({ checkedAt: oldTime });
const offline = () => { throw new Error("local offline fixture"); };

test("an acknowledged native Solo pass survives a failed, signed-out, stale, contradictory or foreign account read", async () => {
  for (const action of ["check", "submit"] as const) {
    for (const refreshAccount of [offline, () => ({ authenticated: false } as MobileAccountResponse), () => account(previous), () => account(receipt({ id: "another-quest", action })), () => account(receipt({ action, status: "failed" }))]) {
      assert.match(await resolveMobileSoloProofFeedback({ acknowledgement: ack(action), action, challengeId: questId, previousReceipt: previous, refreshAccount, formatReceipt }), passFallback);
    }
    assert.equal(await resolveMobileSoloProofFeedback({ acknowledgement: ack(action), action, challengeId: questId, previousReceipt: previous, refreshAccount: () => account(receipt({ action, status: "passed" })), formatReceipt }), "Quest completed. Your proof is ready.");
  }
});

test("generic ACK uses only a new matching account receipt of the actual action; stale, wrong-action and missing rows remain unsynced", async () => {
  for (const action of ["check", "submit"] as const) {
    const acknowledgement = ack(action, questId, false);
    for (const refreshAccount of [offline, () => account(null), () => account(previous), () => account(receipt({ checkedAt: "2026-12-03T10:00:00.000Z", action })), () => account(receipt({ id: "foreign", action })), () => account(receipt({ action: action === "check" ? "submit" : "check" })), () => account(receipt({ status: "passed", action }))]) {
      assert.match(await resolveMobileSoloProofFeedback({ acknowledgement, action, challengeId: questId, previousReceipt: previous, refreshAccount, formatReceipt }), pendingSync);
    }
    assert.match(await resolveMobileSoloProofFeedback({ acknowledgement, action, challengeId: questId, previousReceipt: previous, refreshAccount: () => account(receipt({ action, status: "failed" })), formatReceipt }), /Fixture game did not meet the condition\./);
    assert.match(await resolveMobileSoloProofFeedback({ acknowledgement, action, challengeId: questId, previousReceipt: previous, refreshAccount: () => account(receipt({ action, status: "pending" })), formatReceipt }), /No qualifying game found yet/);
  }
});

test("unconfirmed/mismatched native proof ACK cannot borrow a fresh account receipt or imply successful completion", async () => {
  for (const acknowledgement of [null, { ...ack(), ok: false }, { ...ack(), authenticated: false }, { ...ack(), action: "submit" }, { ...ack(), challengeId: "wrong-quest" }, { ...ack(), message: "Quest completed from submitted game." }]) {
    await assert.rejects(resolveMobileSoloProofFeedback({ acknowledgement, action: "check", challengeId: questId, previousReceipt: previous, refreshAccount: () => assert.fail("unconfirmed ACK must not be reported as a confirmed proof"), formatReceipt }), unconfirmed);
  }
});

// Invoke the actual component handlers with local fixtures rather than an invented analogue.
const detail = new Function("authenticated", "authBridge", "proofGameReference", "setActionState", "runMobileQuestAction", "challenge", "account", "onAccountUpdated", "onSelectTab", "resolveMobileSoloProofFeedback", "getCheckActionMessage", `${compile(declaration("normalizeProofGameReference").getText(source) + "\n" + nestedHandler("AccountQuestDetailCard", "runAction"))}\nreturn runAction;`);
const active = new Function("signedIn", "authBridge", "onAccountUpdated", "setActionState", "runMobileQuestAction", "resolveMobileSoloProofFeedback", "getCheckActionMessage", `${compile(nestedHandler("QuestBoardDashboard", "runActiveCheck"))}\nreturn runActiveCheck;`);
function customHandler(component: string) {
  const found: ts.ArrowFunction[] = [];
  const walk = (node: ts.Node) => {
    if (ts.isJsxAttribute(node) && node.name.getText(source) === "onCheck" && node.initializer && ts.isJsxExpression(node.initializer) && node.initializer.expression && ts.isArrowFunction(node.initializer.expression)) found.push(node.initializer.expression);
    ts.forEachChild(node, walk);
  };
  walk(declaration(component));
  assert.equal(found.length, 1);
  return new Function("signedIn", "signedInAccount", "authBridge", "onAccountUpdated", "runMobileQuestAction", "resolveMobileSoloProofFeedback", "getCheckActionMessage", `${compile(`const handler = ${found[0].getText(source)};`)}\nreturn handler;`);
}

test("the actual native official detail, active modal and both custom proof handlers preserve the matching ACK without a second mutation", async () => {
  const auth = { isSignedIn: true, getSessionToken: async () => null };
  const requests: { action: Action; challengeId: string; gameId?: string }[] = [];
  const mutation = async (input: { action: Action; challengeId: string; gameId?: string }) => {
    requests.push(input);
    return ack(input.action, input.challengeId);
  };
  const nextAccount = () => ({ authenticated: false });
  const state: Feedback[] = [];
  const publish = (next: Feedback) => { state.push(next); };
  for (const action of ["check", "submit"] as const) {
    const run = detail(true, auth, "fixture1", publish, mutation, { id: questId }, { latestReceipt: previous }, nextAccount, () => assert.fail("wrong navigation"), resolveMobileSoloProofFeedback, formatReceipt);
    await run(action);
    assert.match(state.at(-1)?.message ?? "", passFallback);
    assert.equal(state.at(-1)?.error, null);
  }
  const current = active({ activeQuest: { id: questId, completed: false }, latestReceipt: previous }, auth, nextAccount, publish, mutation, resolveMobileSoloProofFeedback, formatReceipt);
  assert.match((await current()).message, passFallback);
  for (const component of ["QuestBoardDashboard", "SideQuestsScreen"]) {
    const run = customHandler(component)({ latestReceipt: previous }, { latestReceipt: previous }, auth, nextAccount, mutation, resolveMobileSoloProofFeedback, formatReceipt);
    assert.match(await run("custom-fixture", "fixture1"), passFallback);
  }
  assert.equal(requests.length, 5);
  assert.deepEqual(requests.map(({ action, challengeId }) => [action, challengeId]), [["check", questId], ["submit", questId], ["check", questId], ["submit", "custom-fixture"], ["submit", "custom-fixture"]]);
});

test("the actual official detail handler reports unsynced generic ACK and rejects a different challenge ACK", async () => {
  let state: Feedback | null = null;
  const publish = (next: Feedback) => { state = next; };
  const auth = { isSignedIn: true, getSessionToken: async () => null };
  for (const acknowledgement of [ack("check", questId, false), ack("check", "foreign")]) {
    let calls = 0;
    const run = detail(true, auth, "", publish, async () => { calls += 1; return acknowledgement; }, { id: questId }, { latestReceipt: previous }, () => account(previous), () => assert.fail("wrong navigation"), resolveMobileSoloProofFeedback, formatReceipt);
    await run("check");
    assert.equal(calls, 1);
    const result = state as Feedback | null;
    assert.equal(result?.busy, false);
    if (acknowledgement.challengeId === questId) assert.match(result?.message ?? "", pendingSync);
    else assert.match(result?.error ?? "", unconfirmed);
  }
});
