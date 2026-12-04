import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = ts.createSourceFile("App.tsx", readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const screen = source.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === "MultiplayerSideQuestsScreen");
assert.ok(screen?.body);
const handler = screen.body.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === "runGroupQuestAction");
assert.ok(handler);
const compiled = ts.transpileModule(handler.getText(source), { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
const createHandler = new Function("authBridge", "showNativeOnlyNotice", "setGroupQuestActionState", "runMobileGroupQuestAction", "onAccountUpdated", "waitMs", "setJoinedMultiplayerId", "setOfficialMultiplayerId", "setPublicMultiplayerId", "setInviteKey", `${compiled}\nreturn runGroupQuestAction;`);

type Action = "join" | "leave" | "refresh" | "update" | "remove-participant";
type Status = { busy: boolean; questId: string | null; message: string | null; error: string | null; confirmedInviteQuestId?: string };
type Selection = { joined: string | null; official: string | null; public: string | null };
const code = "synthetic-invite";
const resolvedId = "private-knights-fixture";
const receipt = (id = resolvedId) => ({ apiVersion: 1, authenticated: true, ok: true, action: "join", groupQuestId: id, message: "Joined Multiplayer Side Quest." });

function fixture({ result = receipt(), refresh = () => undefined, requestError, signedIn = true }: { result?: unknown; refresh?: () => unknown; requestError?: Error; signedIn?: boolean } = {}) {
  let state: Status = { busy: false, questId: null, message: null, error: null };
  let input = code;
  const selection: Selection = { joined: "previous-joined", official: "previous-official", public: "previous-public" };
  const requests: { groupQuestId: string; action: Action; payload?: Record<string, unknown> }[] = [];
  const refreshes: number[] = [];
  const waits: number[] = [];
  const notices: string[] = [];
  const setSelection = (key: keyof Selection) => (value: string | null | ((previous: string | null) => string | null)) => {
    selection[key] = typeof value === "function" ? value(selection[key]) : value;
  };
  const run = createHandler(
    { isSignedIn: signedIn, getSessionToken: async () => null },
    (message: string) => notices.push(message),
    (value: Status) => { state = value; },
    async (request: { groupQuestId: string; action: Action; payload?: Record<string, unknown> }) => {
      requests.push(request);
      if (requestError) throw requestError;
      return result;
    },
    () => { refreshes.push(refreshes.length + 1); return refresh(); },
    (ms: number) => { waits.push(ms); },
    setSelection("joined"), setSelection("official"), setSelection("public"),
    (update: (previous: string) => string) => { input = update(input); },
  ) as (id: string, action: Action, payload?: Record<string, unknown>) => Promise<void>;
  return {
    run, join: () => run("invite", "join", { inviteKey: code }), requests, refreshes, waits, notices, selection,
    editInvite(value: string) { input = value; },
    get invite() { return input; }, get state() { return state; },
  };
}

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((complete) => { resolve = complete; });
  return { promise, resolve };
}

test("the actual private invite join handler selects the exact acknowledged joined table only after existing bounded account reads", async () => {
  const first = deferred();
  const second = deferred();
  let refreshCount = 0;
  const h = fixture({ refresh: () => ++refreshCount === 1 ? first.promise : second.promise });
  const running = h.join();
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(h.state.busy, true);
  assert.deepEqual(h.refreshes, [1]);
  assert.equal(h.requests.length, 1);
  assert.equal(h.selection.joined, "previous-joined");
  first.resolve();
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.deepEqual(h.refreshes, [1, 2]);
  assert.deepEqual(h.waits, [450]);
  assert.equal(h.state.busy, true);
  second.resolve();
  await running;

  assert.deepEqual(h.selection, { joined: resolvedId, official: null, public: null });
  assert.deepEqual(h.state, { busy: false, questId: "invite", message: "Joined Multiplayer Side Quest.", error: null, confirmedInviteQuestId: resolvedId });
  assert.equal(h.invite, "");
  assert.equal(h.requests.length, 1);
  assert.equal(h.requests[0].groupQuestId, "invite");
  assert.deepEqual(h.requests[0].payload, { inviteKey: code });
});

test("a failed or stale account refresh cannot turn an acknowledged invite join into a failed mutation", async () => {
  for (const refresh of [() => { throw new Error("refresh failed fixture"); }, () => null]) {
    const h = fixture({ refresh });
    h.editInvite("new-unsent-invite");
    await h.join();
    assert.equal(h.state.busy, false);
    assert.equal(h.state.error, null);
    assert.equal(h.state.confirmedInviteQuestId, resolvedId);
    assert.equal(h.selection.joined, resolvedId);
    assert.equal(h.invite, "new-unsent-invite", "do not erase an invite typed while the earlier request was outstanding");
    assert.equal(h.requests.length, 1);
  }
});

test("failed or unconfirmed invite joins never select a guessed detail or replay the mutation", async () => {
  for (const result of [{ ...receipt(), groupQuestId: undefined }, receipt("invite"), receipt("new"), receipt("  "), { ...receipt(), ok: false }, { ...receipt(), action: "refresh" }, { ...receipt(), authenticated: false }, null]) {
    const h = fixture({ result });
    await h.join();
    assert.deepEqual(h.selection, { joined: "previous-joined", official: "previous-official", public: "previous-public" });
    assert.equal(h.state.busy, false);
    assert.equal(h.state.message, null);
    assert.equal(h.state.confirmedInviteQuestId, undefined);
    assert.match(h.state.error ?? "", /Could not confirm.*Check My Multiplayer before trying again/);
    assert.equal(h.invite, code);
    assert.equal(h.requests.length, 1);
    assert.equal(h.refreshes.length, 0);
  }
  const declined = fixture({ requestError: new Error("Invite refused fixture") });
  await declined.join();
  assert.equal(declined.state.error, "Invite refused fixture");
  assert.equal(declined.state.confirmedInviteQuestId, undefined);
  assert.equal(declined.requests.length, 1);
  assert.equal(declined.refreshes.length, 0);
  const signedOut = fixture({ signedIn: false });
  await signedOut.join();
  assert.equal(signedOut.notices.length, 1);
  assert.equal(signedOut.requests.length, 0);
});

test("ordinary public and official joins retain their original selection behavior; an invite resolving an official table uses only its official detail", async () => {
  for (const id of ["public-table-fixture", "official-table-fixture"]) {
    const h = fixture({ result: receipt(id) });
    await h.run(id, "join");
    assert.deepEqual(h.selection, { joined: null, official: id, public: id });
    assert.equal(h.state.questId, id);
    assert.equal(h.state.confirmedInviteQuestId, undefined);
    assert.deepEqual(h.refreshes, [1, 2]);
  }
  const official = fixture({ result: receipt("official-table-fixture") });
  await official.join();
  assert.deepEqual(official.selection, { joined: null, official: "official-table-fixture", public: null });
  assert.equal(official.state.confirmedInviteQuestId, "official-table-fixture");
});

// Test the actual detail selectors as well as the mutation handler. A receipt
// alone is not an account-backed detail row.
const declarations = screen.body.statements.flatMap((statement) => ts.isVariableStatement(statement) ? [...statement.declarationList.declarations] : []);
const detailNames = ["joinedMultiplayerQuest", "officialMultiplayerQuest", "inviteJoinSynced"];
const selectors = detailNames.map((name) => {
  const declaration = declarations.find((candidate) => ts.isIdentifier(candidate.name) && candidate.name.text === name);
  assert.ok(declaration);
  return `const ${declaration.getText(source)};`;
});
const evaluate = new Function("joinedMultiplayerId", "officialMultiplayerId", "confirmedInviteQuestId", "activeGroupQuests", "closedGroupQuests", "closedUserGroupQuests", "allOfficialGroupQuests", "officialPublicGroupQuests", "signedInAccount", "findSignedOutPublicMultiplayerQuest", `${selectors.join("\n")}\nreturn { ${detailNames.join(", ")} };`);
type Table = { id: string; joinState: "Join" | "Joined" };
function details({ id = resolvedId, rows = [] as Table[], official = false, signedIn = true } = {}) {
  return evaluate(official ? null : id, official ? id : null, id, official ? [] : rows, [], [], official ? rows : [], official ? rows : [], signedIn ? {} : null, (tables: Table[], selectedId: string) => tables.find((table) => table.id === selectedId) ?? null);
}

test("confirmed invite details wait for an actual joined account row, retaining success guidance during stale reads", () => {
  const privateJoined = { id: resolvedId, joinState: "Joined" as const };
  const unrelated = { id: "different-fixture", joinState: "Joined" as const };
  for (const rows of [[], [unrelated]]) {
    assert.deepEqual(details({ rows }), { joinedMultiplayerQuest: null, officialMultiplayerQuest: null, inviteJoinSynced: false });
  }
  assert.deepEqual(details({ rows: [privateJoined] }), { joinedMultiplayerQuest: privateJoined, officialMultiplayerQuest: null, inviteJoinSynced: true });
  const officialId = "official-fixture";
  const oldOfficial = { id: officialId, joinState: "Join" as const };
  const joinedOfficial = { id: officialId, joinState: "Joined" as const };
  for (const signedIn of [true, false]) {
    assert.deepEqual(details({ id: officialId, rows: [oldOfficial], official: true, signedIn }), { joinedMultiplayerQuest: null, officialMultiplayerQuest: null, inviteJoinSynced: false });
  }
  assert.deepEqual(details({ id: officialId, rows: [joinedOfficial], official: true }), { joinedMultiplayerQuest: null, officialMultiplayerQuest: joinedOfficial, inviteJoinSynced: true });
  assert.match(screen.getText(source), /confirmedInviteQuestId && !inviteJoinSynced \? " Your join is saved, but the table has not synced to your account yet\. Refresh the app to load it rather than joining again\./);
  assert.match(screen.getText(source), /confirmedInviteQuestId === joinedMultiplayerQuest\?\.id\) \? groupQuestActionState\.message/);
});
