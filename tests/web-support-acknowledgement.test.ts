import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import type { MobileWebSupportMessage } from "../src/components/mobile-support-composer";

const sourceText = readFileSync(new URL("../src/components/mobile-support-composer.tsx", import.meta.url), "utf8");
const source = ts.createSourceFile("mobile-support-composer.tsx", sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const handlers: string[] = [];
function collect(node: ts.Node) {
  if (ts.isFunctionDeclaration(node) && node.name?.text === "submitSupport") handlers.push(node.getText(source));
  ts.forEachChild(node, collect);
}
collect(source);
assert.equal(handlers.length, 1, "Expected the actual web Support composer handler");
const compiled = ts.transpileModule(handlers[0], { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
const createHandler = new Function("signedIn", "message", "setState", "getWebSupportDiagnostics", "accountContext", "fetch", "setMessages", "setMessage", `${compiled}\nreturn submitSupport;`);

type MockResponse = { ok: boolean; json(): Promise<unknown> };
type State = { busy: boolean; message: string | null; error: string | null };
const response = (ok: boolean, value: unknown): MockResponse => ({ ok, json: async () => value });
const draft = "Synthetic support note";
const diagnostics = "Synthetic local diagnostics";
const sentReceipt: MobileWebSupportMessage = { id: "fixture-message", at: "2026-12-03T10:00:00Z", message: `${draft}\n\n---\n${diagnostics}`, source: "website" };

async function submit(mockFetch: () => Promise<MockResponse>, signedIn = true, note = draft, editWhileSending?: string) {
  let currentDraft = note;
  let state: State = { busy: false, message: null, error: null };
  let thread: MobileWebSupportMessage[] = [];
  const requests: unknown[] = [];
  const handler = createHandler(
    signedIn, note,
    (value: State) => { state = value; },
    () => diagnostics,
    null,
    async (url: string, options: { method: string; body: string }) => {
      assert.equal(url, "/api/support");
      assert.equal(options.method, "POST");
      requests.push(JSON.parse(options.body));
      if (editWhileSending !== undefined) currentDraft = editWhileSending;
      return mockFetch();
    },
    (update: (messages: MobileWebSupportMessage[]) => MobileWebSupportMessage[]) => { thread = update(thread); },
    (value: string | ((current: string) => string)) => { currentDraft = typeof value === "function" ? value(currentDraft) : value; },
  ) as (event: { preventDefault(): void }) => Promise<void>;
  await handler({ preventDefault() {} });
  return { currentDraft, state, thread, requests };
}

const uncertainGuidance = /Could not confirm your support message.*Your draft is still here.*check the Support conversation in another tab before sending again/i;

test("interrupted or unacknowledged web support responses never discard the note or claim it was sent", async () => {
  const cases = [
    async () => { throw new Error("offline fixture"); },
    async () => ({ ok: true, json: async () => { throw new Error("truncated JSON fixture"); } }),
    async () => response(true, {}),
    async () => response(true, { ok: false, message: "Contradictory HTTP success" }),
    async () => response(true, { ok: true }),
    async () => response(true, { ok: true, supportMessage: { ...sentReceipt, at: "invalid date" } }),
    async () => response(true, { ok: true, supportMessage: { ...sentReceipt, source: "admin" } }),
  ];
  for (const candidate of cases) {
    const result = await submit(candidate);
    assert.equal(result.currentDraft, draft);
    assert.equal(result.state.busy, false);
    assert.equal(result.state.message, null);
    assert.match(result.state.error ?? "", uncertainGuidance);
    assert.deepEqual(result.thread, []);
    assert.deepEqual(result.requests, [{ message: sentReceipt.message }]);
  }
});

test("known support refusal preserves actual message, draft and enabled controls", async () => {
  const result = await submit(async () => response(false, { ok: false, message: "Sign in before sending a support message." }));
  assert.deepEqual(result, { currentDraft: draft, state: { busy: false, message: null, error: "Sign in before sending a support message." }, thread: [], requests: [{ message: sentReceipt.message }] });
});

test("confirmed support receipt is appended once and clears only the acknowledged draft", async () => {
  const result = await submit(async () => response(true, { ok: true, message: "Message sent.", supportMessage: sentReceipt }));
  assert.deepEqual(result, { currentDraft: "", state: { busy: false, message: "Message sent.", error: null }, thread: [sentReceipt], requests: [{ message: sentReceipt.message }] });
  const withNewDraft = await submit(async () => response(true, { ok: true, message: "Message sent.", supportMessage: sentReceipt }), true, draft, "New unsent note");
  assert.deepEqual(withNewDraft, { currentDraft: "New unsent note", state: { busy: false, message: "Message sent.", error: null }, thread: [sentReceipt], requests: [{ message: sentReceipt.message }] });
});

test("signed-out or too-short notes do not start a support request", async () => {
  const unavailable = async () => assert.fail("must not fetch");
  for (const [signedIn, note, expected] of [[false, draft, "Sign in first so the support note can attach to your account."], [true, "a", "Write a little more so the note is useful."]] as const) {
    const result = await submit(unavailable, signedIn, note);
    assert.equal(result.state.error, expected);
    assert.equal(result.currentDraft, note);
    assert.equal(result.requests.length, 0);
  }
});

test("actual Support composer exposes inline outcome semantics and the existing disabled send control", () => {
  assert.match(sourceText, /<p className="sqc-inline-success" role="status">\{state\.message\}<\/p>/);
  assert.match(sourceText, /<p className="sqc-inline-error" role="alert">\{state\.error\}<\/p>/);
  assert.match(sourceText, /<button type="submit" disabled=\{state\.busy\}>/);
});
