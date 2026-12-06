import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

import { submitMobileSupportMessage } from "../apps/mobile/src/api/sqc";
import { buildMobileSupportMessage } from "../apps/mobile/src/support/buildMobileSupportMessage";
import { confirmedMobileSupportReceipt, MobileSupportRefusal, MOBILE_SUPPORT_UNCONFIRMED } from "../apps/mobile/src/support/mobileSupportSubmission";
import type { MobileSupportMessage } from "../apps/mobile/src/types/sqc";

const sourceText = readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
const source = ts.createSourceFile("App.tsx", sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const handlers: string[] = [];
function collect(node: ts.Node) {
  if (ts.isFunctionDeclaration(node) && node.name?.text === "submitSupport") handlers.push(node.getText(source));
  ts.forEachChild(node, collect);
}
collect(source);
assert.equal(handlers.length, 1, "Expected the actual native Support composer handler");
const compiled = ts.transpileModule(handlers[0], { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
const createHandler = new Function("canComposeSupportMessage", "supportDraft", "supportSubmitInFlight", "signedIn", "authBridge", "buildMobileSupportMessage", "buildMobileSupportDiagnostics", "submitMobileSupportMessage", "confirmedMobileSupportReceipt", "MobileSupportRefusal", "MOBILE_SUPPORT_UNCONFIRMED", "setSubmitState", "setLocalSupportMessages", "setSupportDraft", `${compiled}\nreturn submitSupport;`);

type Draft = { message: string; includeDiagnostics: boolean };
type State = { busy: boolean; message: string | null; error: string | null };
const original: Draft = { message: "First support note", includeDiagnostics: false };
const date = "2026-12-04T10:00:00Z";
const receipt: MobileSupportMessage = { id: "fixture-mobile-ack", at: date, message: original.message, source: "mobile" };
const acknowledgement = { apiVersion: 1, authenticated: true, ok: true, submittedAt: date, message: "Message sent.", supportMessage: receipt };

async function submit({ send = async () => acknowledgement, draft = original, edit, duplicate = false, signedIn = true }: {
  send?: () => Promise<unknown>;
  draft?: Draft;
  edit?: Draft;
  duplicate?: boolean;
  signedIn?: boolean;
} = {}) {
  let current = { ...draft };
  let state: State = { busy: false, message: null, error: null };
  let thread: MobileSupportMessage[] = [];
  const requests: string[] = [];
  const inFlight = { current: false };
  let reportStart!: () => void;
  const started = new Promise<void>((resolve) => { reportStart = resolve; });
  let continueSend!: () => void;
  const pendingAck = new Promise<void>((resolve) => { continueSend = resolve; });
  const handler = createHandler(
    signedIn, draft, inFlight, null, { getSessionToken: async () => "fixture-token" },
    buildMobileSupportMessage, () => "fixture diagnostics",
    async ({ message }: { message: string }) => {
      requests.push(message);
      reportStart();
      await pendingAck;
      return send();
    },
    confirmedMobileSupportReceipt, MobileSupportRefusal, MOBILE_SUPPORT_UNCONFIRMED,
    (value: State) => { state = value; },
    (update: (messages: MobileSupportMessage[]) => MobileSupportMessage[]) => { thread = update(thread); },
    (update: (value: Draft) => Draft) => { current = update(current); },
  ) as () => Promise<void>;
  const first = handler();
  if (signedIn && draft.message.trim().length >= 3) {
    await started;
    assert.equal(state.busy, true);
    if (edit) current = { ...edit };
    if (duplicate) await handler(); // Same rendered closure while the original is in flight.
    continueSend();
  }
  await first;
  return { current, state, thread, requests, inFlight: inFlight.current };
}

test("confirmed native receipt clears only the acknowledged draft and preserves new edits", async () => {
  const clean = await submit();
  assert.deepEqual(clean.current, { message: "", includeDiagnostics: false });
  assert.deepEqual(clean.thread, [receipt]);
  assert.equal(clean.state.error, null);
  assert.match(clean.state.message ?? "", /Message sent/);
  const next = { message: "New unsent note", includeDiagnostics: true };
  const edited = await submit({ edit: next, duplicate: true });
  assert.deepEqual(edited.current, next);
  assert.deepEqual(edited.thread, [receipt]);
  assert.deepEqual(edited.requests, [original.message]);
  assert.equal(edited.inFlight, false);
  const toggleOnly = await submit({ edit: { ...original, includeDiagnostics: true } });
  assert.deepEqual(toggleOnly.current, { message: "", includeDiagnostics: true });
  const withDiagnostics = { ...original, includeDiagnostics: true };
  const originalWithDiagnostics = `${original.message}\n\n---\nfixture diagnostics`;
  const diagAck = { ...acknowledgement, supportMessage: { ...receipt, message: originalWithDiagnostics } };
  const updatedWithSameDiagnostics = await submit({ draft: withDiagnostics, edit: next, send: async () => diagAck });
  assert.deepEqual(updatedWithSameDiagnostics.current, next);
  assert.deepEqual(updatedWithSameDiagnostics.requests, [originalWithDiagnostics]);
});

test("interrupted or malformed native acknowledgements never claim success or discard a note", async () => {
  const cases: Array<() => Promise<unknown>> = [
    async () => { throw new Error("offline fixture"); },
    async () => undefined,
    async () => ({}),
    async () => ({ ...acknowledgement, ok: false }),
    async () => ({ ...acknowledgement, authenticated: false }),
    async () => ({ ...acknowledgement, apiVersion: 2 }),
    async () => ({ ...acknowledgement, supportMessage: undefined }),
    async () => ({ ...acknowledgement, submittedAt: "invalid date" }),
    async () => ({ ...acknowledgement, supportMessage: { ...receipt, at: "2026-12-04T10:01:00Z" } }),
    async () => ({ ...acknowledgement, supportMessage: { ...receipt, source: "admin" } }),
    async () => ({ ...acknowledgement, supportMessage: { ...receipt, message: "Different message" } }),
    async () => ({ ...acknowledgement, supportMessage: { ...receipt, id: "" } }),
  ];
  for (const send of cases) {
    const result = await submit({ send, edit: { message: "New unsent note", includeDiagnostics: true } });
    assert.deepEqual(result.current, { message: "New unsent note", includeDiagnostics: true });
    assert.deepEqual(result.state, { busy: false, message: null, error: MOBILE_SUPPORT_UNCONFIRMED });
    assert.deepEqual(result.thread, []);
    assert.deepEqual(result.requests, [original.message]);
    assert.equal(result.inFlight, false);
  }
});

test("confirmed API refusal is distinct from an unknown outcome and preserves the exact draft", async () => {
  const refusal = "Sign in before sending a support message.";
  const expected = await submit({ send: async () => { throw new MobileSupportRefusal(refusal); } });
  assert.deepEqual(expected.current, original);
  assert.equal(expected.state.error, refusal);
  assert.deepEqual(expected.thread, []);
  for (const [signedIn, draft] of [[false, original], [true, { message: "a", includeDiagnostics: false }]] as const) {
    const unavailable = await submit({ signedIn, draft, send: async () => assert.fail("must not send") });
    assert.deepEqual(unavailable.current, draft);
    assert.deepEqual(unavailable.requests, []);
    assert.equal(unavailable.inFlight, false);
  }
});

test("mobile support API recognizes only matching actual refusal status and schema", async () => {
  const originalFetch = globalThis.fetch;
  try {
    for (const [status, payload, expected] of [
      [401, { apiVersion: 1, authenticated: false, ok: false, message: "Sign in before sending a support message." }, "Sign in before sending a support message."],
      [400, { apiVersion: 1, authenticated: true, ok: false, message: "Send a short support message." }, "Send a short support message."],
      [503, { apiVersion: 1, authenticated: true, ok: false, message: "Service uncertain" }, MOBILE_SUPPORT_UNCONFIRMED],
      [401, { message: "Sign in before sending a support message." }, MOBILE_SUPPORT_UNCONFIRMED],
      [400, { apiVersion: 1, authenticated: true, ok: false, message: "Unrecognized message" }, MOBILE_SUPPORT_UNCONFIRMED],
    ] as const) {
      globalThis.fetch = async (url) => {
        assert.match(String(url), /\/api\/mobile\/support$/);
        return Response.json(payload, { status });
      };
      await assert.rejects(submitMobileSupportMessage({ sessionToken: "fixture-token", message: original.message }), (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.equal(error.message, expected);
        assert.equal(error instanceof MobileSupportRefusal, expected !== MOBILE_SUPPORT_UNCONFIRMED);
        return true;
      });
    }
    globalThis.fetch = async () => Response.json(acknowledgement);
    assert.deepEqual(confirmedMobileSupportReceipt(await submitMobileSupportMessage({ sessionToken: "fixture-token", message: original.message }), original.message), receipt);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("receipt matches the existing mobile server bound and keeps only needed confirmed fields", () => {
  const sent = "x".repeat(2500);
  assert.deepEqual(confirmedMobileSupportReceipt({ ...acknowledgement, supportMessage: { ...receipt, message: sent.slice(0, 2400), accountEmail: "fixture" } }, sent), { ...receipt, message: sent.slice(0, 2400) });
});
