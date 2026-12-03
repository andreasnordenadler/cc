import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { getGroupQuestEditEndpoint } from "../src/lib/groupquest-edit-access";

const sourceText = readFileSync(new URL("../src/components/group-quest-edit-form.tsx", import.meta.url), "utf8");
const source = ts.createSourceFile("group-quest-edit-form.tsx", sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const functions = new Map<string, string>();
function collectFunctions(node: ts.Node) {
  if (ts.isFunctionDeclaration(node) && node.name) functions.set(node.name.text, node.getText(source));
  ts.forEachChild(node, collectFunctions);
}
collectFunctions(source);
const save = functions.get("save");
const toIso = functions.get("toIsoFromDateTimeLocal");
assert.ok(save && toIso, "Expected the actual host edit save and date conversion functions");
const compiled = ts.transpileModule(`${toIso}\n${save}`, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
const createHandler = new Function("setSaving", "setError", "fetch", "getGroupQuestEditEndpoint", "groupQuest", "name", "inviteCopy", "inviteMode", "inviteKey", "selectedQuestIds", "providerMode", "selectedProvider", "official", "officialLabel", "startAt", "endAt", "rules", "window", `${compiled}\nreturn save;`);

type MockResponse = { ok: boolean; json(): Promise<unknown> };
const response = (ok: boolean, value: unknown): MockResponse => ({ ok, json: async () => value });
const startAt = "2026-12-03T11:00:00Z";
const endAt = "2026-12-04T11:00:00Z";
const fixtureEdits = {
  name: "Edited fixture table",
  inviteCopy: "Edited invite description",
  inviteMode: "public",
  questIds: ["fixture-quest", "another-fixture-quest"],
  providerMode: "both",
  providerLabel: "Lichess or Chess.com",
  official: false,
  officialLabel: "",
  startAt: new Date(startAt).toISOString(),
  endAt: new Date(endAt).toISOString(),
  rules: { rated: "Rated only" },
};

function fixture(mockFetch: () => Promise<MockResponse>) {
  let saving = false;
  let error = "";
  const requests: unknown[] = [];
  const destinations: string[] = [];
  const handler = createHandler(
    (value: boolean) => { saving = value; },
    (value: string) => { error = value; },
    async (url: string, options: { method: string; body: string }) => {
      assert.equal(url, "/api/groupquests/fixture-table");
      assert.equal(options.method, "PATCH");
      requests.push(JSON.parse(options.body));
      return mockFetch();
    },
    getGroupQuestEditEndpoint,
    { id: "fixture-table" }, fixtureEdits.name, fixtureEdits.inviteCopy, fixtureEdits.inviteMode, "unused-fixture",
    fixtureEdits.questIds, fixtureEdits.providerMode, { label: fixtureEdits.providerLabel }, fixtureEdits.official,
    fixtureEdits.officialLabel, startAt, endAt, fixtureEdits.rules,
    { location: { set href(value: string) { destinations.push(value); } } },
  ) as () => Promise<void>;
  return { save: handler, snapshot: () => ({ saving, error, requests, destinations }) };
}

const uncertainGuidance = /Could not confirm the save.*Your edits are still in this editor.*check the table in another tab before saving again/i;

test("interrupted host save leaves the unchanged form retryable and never resends automatically", async () => {
  let attempt = 0;
  const h = fixture(async () => {
    attempt += 1;
    if (attempt === 1) throw new Error("offline fixture");
    return response(true, { ok: true, href: "/groupquests/fixture-table" });
  });
  await h.save();
  assert.equal(h.snapshot().saving, false);
  assert.match(h.snapshot().error, uncertainGuidance);
  assert.deepEqual(h.snapshot().requests, [fixtureEdits]);
  assert.deepEqual(h.snapshot().destinations, []);

  // Only another explicit user action sends the exactly preserved edit body.
  await h.save();
  assert.deepEqual(h.snapshot().requests, [fixtureEdits, fixtureEdits]);
  assert.deepEqual(h.snapshot().destinations, ["/groupquests/fixture-table"]);
  assert.equal(h.snapshot().error, "");
});

test("unconfirmed successful HTTP responses keep the editor and do not navigate", async () => {
  const cases: MockResponse[] = [
    { ok: true, json: async () => { throw new Error("truncated JSON fixture"); } },
    response(true, { href: "/groupquests/fixture-table" }),
    response(true, { ok: false, href: "/groupquests/fixture-table" }),
    response(true, { ok: true, href: "" }),
    response(true, { ok: true, href: { invalid: true } }),
  ];
  for (const candidate of cases) {
    const h = fixture(async () => candidate);
    await h.save();
    assert.equal(h.snapshot().saving, false);
    assert.match(h.snapshot().error, uncertainGuidance);
    assert.deepEqual(h.snapshot().requests, [fixtureEdits]);
    assert.deepEqual(h.snapshot().destinations, []);
  }
});

test("known host edit refusals preserve their existing feedback and reset the saving state", async () => {
  for (const [error, expected] of [
    ["finished", "This Multiplayer Side Quest has ended, so final standings and table settings are frozen."],
    ["invalid_payload", "invalid_payload"],
  ]) {
    const h = fixture(async () => response(false, { ok: false, error }));
    await h.save();
    assert.deepEqual(h.snapshot(), { saving: false, error: expected, requests: [fixtureEdits], destinations: [] });
  }
});

test("confirmed host edit retains the exact accepted destination and one PATCH", async () => {
  const h = fixture(async () => response(true, { ok: true, href: "/groupquests/fixture-table?accepted=1" }));
  await h.save();
  assert.deepEqual(h.snapshot(), { saving: true, error: "", requests: [fixtureEdits], destinations: ["/groupquests/fixture-table?accepted=1"] });
  assert.match(sourceText, /<button className="button primary" disabled=\{saving\} onClick=\{save\} type="button">/);
  assert.match(sourceText, /\{error \? <p className="groupquest-join-error" role="alert">\{error\}<\/p>/);
});
