import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { buildCustomProofRequestBody } from "../src/components/custom-side-quest-proof-controls";

const source = ts.createSourceFile("custom-side-quest-proof-controls.tsx", readFileSync(new URL("../src/components/custom-side-quest-proof-controls.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const handlers: string[] = [];
function collectRunHandler(node: ts.Node) {
  if (ts.isFunctionDeclaration(node) && node.name?.text === "run") handlers.push(node.getText(source));
  ts.forEachChild(node, collectRunHandler);
}
collectRunHandler(source);
assert.equal(handlers.length, 1, "Expected the actual Custom/Community Solo action handler");
const compiled = ts.transpileModule(handlers[0], { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
const createHandler = new Function("buildCustomProofRequestBody", "questId", "gameId", "setError", "setMessage", "setBusy", "fetch", "window", `${compiled}\nreturn run;`);

type Action = Parameters<typeof buildCustomProofRequestBody>[0];
type MockResponse = { ok: boolean; json(): Promise<unknown> };
const response = (ok: boolean, body: unknown): MockResponse => ({ ok, json: async () => body });

async function run(action: Action, mockFetch: () => Promise<MockResponse>, gameId = "fixture-game") {
  let busy: Action | "" = "";
  let error = false;
  let message = "";
  let reloads = 0;
  const requests: unknown[] = [];
  const handler = createHandler(
    buildCustomProofRequestBody,
    "fixture-quest",
    gameId,
    (value: boolean) => { error = value; },
    (value: string) => { message = value; },
    (value: Action | "") => { busy = value; },
    async (url: string, options: { method: string; body: string }) => {
      assert.equal(url, "/api/mobile/quest");
      assert.equal(options.method, "POST");
      requests.push(JSON.parse(options.body));
      return mockFetch();
    },
    { location: { reload() { reloads += 1; } } },
  ) as (value: Action) => Promise<void>;
  await handler(action);
  return { busy, error, message, reloads, requests };
}

const uncertainGuidance = /Could not confirm this Side Quest update.*refresh this page to see any saved result before trying again/i;

test("latest and specific Solo proof checks never reload or claim success after response interruption", async () => {
  const candidates = [
    async () => { throw new Error("offline fixture"); },
    async () => ({ ok: true, json: async () => { throw new Error("truncated JSON fixture"); } }),
    async () => response(true, {}),
    async () => response(true, { ok: false, message: "Contradictory HTTP success" }),
    async () => response(true, { message: "Unchecked success message" }),
  ];
  for (const action of ["check", "submit"] as const) {
    for (const candidate of candidates) {
      const result = await run(action, candidate);
      assert.equal(result.error, true);
      assert.match(result.message, uncertainGuidance);
      assert.equal(result.busy, "");
      assert.equal(result.reloads, 0);
      assert.deepEqual(result.requests, [buildCustomProofRequestBody(action, "fixture-quest", "fixture-game")]);
    }
  }
});

test("known HTTP refusal retains the actual server message and enables the button without replay", async () => {
  const result = await run("submit", async () => response(false, { ok: false, message: "Proof check unavailable." }));
  assert.equal(result.error, true);
  assert.equal(result.message, "Proof check unavailable.");
  assert.equal(result.busy, "");
  assert.equal(result.reloads, 0);
  assert.equal(result.requests.length, 1);
  const missingMessage = await run("check", async () => response(false, null));
  assert.equal(missingMessage.error, true);
  assert.match(missingMessage.message, uncertainGuidance);
  assert.equal(missingMessage.busy, "");
  assert.equal(missingMessage.reloads, 0);
});

test("explicit successful acknowledgements preserve server feedback, one reload, and the original request body", async () => {
  for (const action of ["start", "check", "submit", "deactivate", "reset"] as const) {
    const result = await run(action, async () => response(true, { ok: true, message: "Acknowledged fixture action." }));
    assert.equal(result.error, false);
    assert.equal(result.message, "Acknowledged fixture action.");
    assert.equal(result.reloads, 1);
    assert.deepEqual(result.requests, [buildCustomProofRequestBody(action, "fixture-quest", "fixture-game")]);
  }
});

test("other shared lifecycle actions also fail closed on missing acknowledgement", async () => {
  for (const action of ["start", "deactivate", "reset"] as const) {
    const result = await run(action, async () => response(true, {}));
    assert.equal(result.error, true);
    assert.match(result.message, uncertainGuidance);
    assert.equal(result.busy, "");
    assert.equal(result.reloads, 0);
    assert.equal(result.requests.length, 1);
  }
});

test("an acknowledgement without usable display copy retains the normal success fallback", async () => {
  const result = await run("check", async () => response(true, { ok: true, message: { unexpected: true } }));
  assert.equal(result.error, false);
  assert.equal(result.message, "Latest game checked.");
  assert.equal(result.reloads, 1);
});

test("an empty specific game still fails locally before any request", async () => {
  const result = await run("submit", async () => { throw new Error("must not fetch"); }, "  ");
  assert.equal(result.error, true);
  assert.match(result.message, /Paste a Lichess game ID or Chess.com game URL first/);
  assert.equal(result.busy, "");
  assert.equal(result.reloads, 0);
  assert.equal(result.requests.length, 0);
});
