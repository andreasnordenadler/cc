import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = ts.createSourceFile("App.tsx", readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const editor = source.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === "ChessUsernameEditor");
assert.ok(editor?.body);
const effect = editor.body.statements.find((node): node is ts.ExpressionStatement => ts.isExpressionStatement(node) && ts.isCallExpression(node.expression) && node.expression.expression.getText(source) === "useEffect");
assert.ok(effect && ts.isCallExpression(effect.expression));
const handler = editor.body.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === "saveUsernames");
assert.ok(handler);
const compile = (code: string) => ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
const setters = ["setRunnerDisplayName", "setRunnerBio", "setLichessUsername", "setChessComUsername"];
const makeEffect = new Function("account", "savedFields", ...setters, compile(`(${effect.expression.arguments[0].getText(source)})();`));
const makeHandler = new Function("authBridge", "savedFields", "runnerDisplayName", "runnerBio", "lichessUsername", "chessComUsername", "setSaving", "setMessage", "setError", "updateMobileChessUsernames", "onSaved", `${compile(handler.getText(source))}\nreturn saveUsernames;`);

const original = { runnerDisplayName: "First name", runnerBio: "Original bio", lichessUsername: "fixture-one", chessComUsername: "fixture-two" };
type Fields = typeof original;
const fieldKeys = Object.keys(original) as (keyof Fields)[];

function fixture() {
  const savedFields = { current: { ...original } };
  const draft = { ...original };
  const setField = (field: keyof Fields) => (value: string | ((current: string) => string)) => {
    draft[field] = typeof value === "function" ? value(draft[field]) : value;
  };
  const refresh = (next: Fields) => makeEffect({ profile: { displayName: next.runnerDisplayName, bio: next.runnerBio }, chessAccounts: next }, savedFields, ...fieldKeys.map(setField));
  return { savedFields, draft, refresh };
}

test("an account refresh preserves edited profile fields and updates untouched fields", () => {
  const { draft, refresh } = fixture();
  draft.runnerBio = "New unsaved bio";
  draft.chessComUsername = "";
  const next = { ...original, runnerDisplayName: "Updated name", lichessUsername: "updated-fixture", chessComUsername: "server-fixture" };
  refresh(next);
  assert.deepEqual(draft, { ...next, runnerBio: "New unsaved bio", chessComUsername: "" });
  refresh({ ...next, runnerDisplayName: "Another update" });
  assert.equal(draft.runnerBio, "New unsaved bio");
  assert.equal(draft.runnerDisplayName, "Another update");
});

test("confirmed profile save adopts normalized saved fields without losing edits entered while saving", async () => {
  const { draft, refresh, savedFields } = fixture();
  draft.runnerDisplayName = "  Submitted name  ";
  draft.runnerBio = "Submitted bio";
  const submitted = { ...draft };
  let busy = false;
  let message: string | null = null;
  let error: string | null = null;
  let requests = 0;
  const run = makeHandler({ isSignedIn: true, getSessionToken: async () => "inert-fixture" }, savedFields, ...fieldKeys.map((key) => submitted[key]),
    (value: boolean) => { busy = value; }, (value: string | null) => { message = value; }, (value: string | null) => { error = value; },
    async (body: Fields & { sessionToken: string }) => {
      assert.deepEqual(body, { sessionToken: "inert-fixture", ...submitted });
      assert.equal(busy, true);
      requests++;
      draft.runnerBio = "New unsaved bio";
      draft.chessComUsername = "new-fixture";
      return { ok: true, message: "Saved." };
    },
    async () => {
      assert.equal(busy, true);
      refresh({ ...submitted, runnerDisplayName: "Submitted name" });
    }) as () => Promise<void>;
  await run();
  assert.equal(requests, 1);
  assert.equal(busy, false);
  assert.equal(message, "Saved.");
  assert.equal(error, null);
  assert.deepEqual(draft, { ...submitted, runnerDisplayName: "Submitted name", runnerBio: "New unsaved bio", chessComUsername: "new-fixture" });
});

test("a failed profile save keeps the local draft and does not acknowledge it as saved", async () => {
  const { draft, savedFields, refresh } = fixture();
  draft.runnerDisplayName = "Unsuccessful edit";
  let error: string | null = null;
  const run = makeHandler({ isSignedIn: true, getSessionToken: async () => "inert-fixture" }, savedFields, ...fieldKeys.map((key) => draft[key]),
    () => {}, () => {}, (value: string | null) => { error = value; }, async () => { throw new Error("offline fixture"); }, () => assert.fail("must not refresh after failed save")) as () => Promise<void>;
  await run();
  assert.equal(error, "offline fixture");
  assert.deepEqual(savedFields.current, original);
  refresh({ ...original, runnerBio: "Updated server bio" });
  assert.equal(draft.runnerDisplayName, "Unsuccessful edit");
  assert.equal(draft.runnerBio, "Updated server bio");
});
