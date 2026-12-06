import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = ts.createSourceFile("group-quest-refresh-button.tsx", readFileSync(new URL("../src/components/group-quest-refresh-button.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const clickHandlers: string[] = [];
function collectClickHandler(node: ts.Node) {
  if (ts.isJsxAttribute(node) && node.name.getText(source) === "onClick" && node.initializer && ts.isJsxExpression(node.initializer) && node.initializer.expression) {
    clickHandlers.push(node.initializer.expression.getText(source));
  }
  ts.forEachChild(node, collectClickHandler);
}
collectClickHandler(source);
assert.equal(clickHandlers.length, 1, "Expected the actual Multiplayer refresh button click handler");
const compiled = ts.transpileModule(`const handler = ${clickHandlers[0]};`, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
const createHandler = new Function("finished", "setStatus", "setRefreshing", "fetch", "id", "router", "setCompletion", "buildMultiplayerCompletion", "questDetails", `${compiled}\nreturn handler;`);

type MockResponse = { ok: boolean; json(): Promise<unknown> };
const response = (ok: boolean, body: unknown): MockResponse => ({ ok, json: async () => body });
const confirmedBody = {
  ok: true,
  checks: [{ questId: "fixture-one", status: "passed" }, { questId: "fixture-two", status: "pending" }],
  newlyPassedQuestIds: ["fixture-one"],
};

async function click(mockFetch: () => Promise<MockResponse>, finished = false) {
  const statuses: Array<string | null> = [];
  const messages: string[] = [];
  let busy = false;
  let requests = 0;
  let refreshes = 0;
  let celebrations = 0;
  const handler = createHandler(
    finished,
    (status: string | null) => statuses.push(status),
    (value: boolean) => { busy = value; messages.push(`busy:${value}`); },
    async (url: string, options: { method: string }) => {
      assert.equal(url, "/api/groupquests/fixture-table/refresh");
      assert.equal(options.method, "POST");
      requests += 1;
      return mockFetch();
    },
    "fixture-table",
    { refresh() { refreshes += 1; messages.push("refresh"); } },
    () => { celebrations += 1; messages.push("celebration"); },
    (input: { newlyPassedQuestIds: string[] }) => input.newlyPassedQuestIds,
    [],
  ) as () => Promise<void>;
  await handler();
  return { statuses, messages, busy, requests, refreshes, celebrations };
}

test("a dropped proof request settles with clear uncertain-result guidance and no retry, celebration or route refresh", async () => {
  const result = await click(async () => { throw new Error("offline fixture"); });
  assert.match(result.statuses.at(-1) ?? "", /Could not confirm the proof check.*refresh this page to see any saved result before checking again/i);
  assert.equal(result.requests, 1);
  assert.equal(result.refreshes, 0);
  assert.equal(result.celebrations, 0);
  assert.equal(result.busy, false);
});

test("malformed or unconfirmed successful HTTP responses give guidance without claiming proof", async () => {
  const cases: MockResponse[] = [
    { ok: true, json: async () => { throw new Error("not JSON"); } },
    response(true, { checks: [], newlyPassedQuestIds: [] }),
    response(true, { ok: false, checks: [], newlyPassedQuestIds: [] }),
    response(true, { ...confirmedBody, checks: [{ questId: "fixture-one", status: "unknown" }] }),
    response(true, { ...confirmedBody, newlyPassedQuestIds: [null] }),
    response(true, { ...confirmedBody, checks: null }),
    response(true, { ...confirmedBody, newlyPassedQuestIds: ["fixture-two"] }),
  ];
  for (const candidate of cases) {
    const result = await click(async () => candidate);
    assert.match(result.statuses.at(-1) ?? "", /Could not confirm the proof check/i);
    assert.deepEqual({ requests: result.requests, refreshes: result.refreshes, celebrations: result.celebrations, busy: result.busy }, { requests: 1, refreshes: 0, celebrations: 0, busy: false });
  }
});

test("known HTTP refusals retain their guidance without a stale refresh or automatic retry", async () => {
  for (const [error, expected] of [
    ["not_joined", "Join this Multiplayer Side Quest before refreshing checks."],
    ["sign_in_required", "Sign in to refresh Multiplayer Side Quest checks."],
    ["finished", "Final standings are frozen for this Multiplayer Side Quest."],
    ["other", "Could not refresh checks right now."],
  ]) {
    const result = await click(async () => response(false, { error }));
    assert.equal(result.statuses.at(-1), expected);
    assert.deepEqual({ requests: result.requests, refreshes: result.refreshes, celebrations: result.celebrations, busy: result.busy }, { requests: 1, refreshes: 0, celebrations: 0, busy: false });
  }
});

test("confirmed proof updates feedback and refreshes the standings once, with its focus target enabled before celebration", async () => {
  const result = await click(async () => response(true, confirmedBody));
  assert.equal(result.statuses.at(-1), "1 of 2 Side Quests verified from your latest public games.");
  assert.deepEqual({ requests: result.requests, refreshes: result.refreshes, celebrations: result.celebrations, busy: result.busy }, { requests: 1, refreshes: 1, celebrations: 1, busy: false });
  assert.ok(result.messages.indexOf("busy:false") < result.messages.indexOf("celebration"));
});

test("finished tables still refuse without a request", async () => {
  const result = await click(async () => { throw new Error("must not request"); }, true);
  assert.equal(result.statuses.at(-1), "Final standings are frozen for this Multiplayer Side Quest.");
  assert.deepEqual({ requests: result.requests, refreshes: result.refreshes, celebrations: result.celebrations, busy: result.busy }, { requests: 0, refreshes: 0, celebrations: 0, busy: false });
});
