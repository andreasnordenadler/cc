import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { resolveMobileSoloMode } from "../apps/mobile/src/guest/soloPresentationMode";

const source = readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
const app = ts.createSourceFile("App.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const signedInAccount = { authenticated: true, progress: { completedChallengeIds: ["account-completed"] }, activeQuest: { id: "account-active", completed: false }, completedQuests: [{ id: "account-completed" }] };
const signedOutAccount = { authenticated: false };
const guest = { state: { completed: { "guest-completed": {} }, active: { challengeId: "guest-active" } } };

function bindings() {
  return {
    resolveMobileSoloMode,
    isAuthenticatedAccount: (account: { authenticated?: boolean } | null) => account?.authenticated === true,
    useGuestSolo: () => guest,
  };
}

function declaration(name: string) {
  const fn = app.statements.find((statement): statement is ts.FunctionDeclaration => ts.isFunctionDeclaration(statement) && statement.name?.text === name);
  assert.ok(fn?.body, `${name} must exist`);
  return fn;
}

function syntax(name: string) { return declaration(name).getText(app); }

type Element = { type: string; props: Record<string, unknown> | null; children: unknown[] };
const React = {
  Fragment: "Fragment",
  createElement: (type: string, props: Record<string, unknown> | null, ...children: unknown[]): Element => ({ type, props, children }),
};
const styles = new Proxy({}, { get: (_target, key) => key });
const components = {
  React,
  GuestSoloSummary: "GuestSoloSummary", GuestOfficialSoloCard: "GuestOfficialSoloCard", AccountQuestDetailCard: "AccountQuestDetailCard", SoloAccountPendingPanel: "SoloAccountPendingPanel",
  View: "View", Text: "Text", Image: "Image", Pressable: "Pressable", ActivityIndicator: "ActivityIndicator",
  compactStyles: styles, styles,
  SQC_GENERIC_COAT_GLOW_ASSET: "preview-glow", SQC_COAT_OF_ARMS_ASSET: "preview-coat",
};

function execute<T>(script: string, scope: Record<string, unknown>): T {
  const code = ts.transpileModule(`function renderFixture() { ${script} }`, { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2020 } }).outputText;
  return new Function(...Object.keys(scope), `${code}\nreturn renderFixture();`)(...Object.values(scope)) as T;
}

function hasComponent(node: unknown, type: string): boolean {
  if (Array.isArray(node)) return node.some((child) => hasComponent(child, type));
  if (!node || typeof node !== "object" || !("type" in node)) return false;
  return (node as Element).type === type || (node as Element).children.some((child) => hasComponent(child, type));
}

function bridge(isLoaded: boolean, isSignedIn: boolean) { return { isLoaded, isSignedIn }; }
const noop = () => undefined;

test("the actual native and legacy official-detail renderer only exposes guest mutations to a resolved signed-out session", async () => {
  const scope = { ...components, ...bindings(), onAccountUpdated: noop, onSelectTab: noop };
  async function render(authBridge: ReturnType<typeof bridge>, account: unknown) {
    const props = { challenge: { id: "official", title: "A Side Quest", objective: "Play a game" }, authBridge, account, onAccountUpdated: noop, onSelectTab: noop };
    return execute<Element>(`${syntax("SelectedQuestDetailCard")}\nreturn SelectedQuestDetailCard(props);`, { ...scope, props });
  }
  assert.equal((await render(bridge(true, false), signedOutAccount)).type, "GuestOfficialSoloCard");
  assert.equal((await render(bridge(true, true), signedInAccount)).type, "AccountQuestDetailCard");
  for (const [auth, account] of [[bridge(false, false), null], [bridge(false, true), signedInAccount], [bridge(true, true), null], [bridge(true, true), signedOutAccount]] as const) {
    const pending = await render(auth, account);
    assert.equal(hasComponent(pending, "GuestOfficialSoloCard"), false);
    assert.equal(hasComponent(pending, "AccountQuestDetailCard"), false);
    assert.equal(hasComponent(pending, "SoloAccountPendingPanel"), true);
  }
  assert.equal((await render(bridge(true, false), signedOutAccount)).type, "GuestOfficialSoloCard", "sign-out restores the device-local lane, not the account lane");
  assert.match(syntax("QuestBoardDashboard"), /<SelectedQuestDetailCard challenge=\{detailChallenge\} account=\{account\} authBridge=\{authBridge\}/);
  assert.match(syntax("SideQuestsScreen"), /<SelectedQuestDetailCard challenge=\{selectedChallenge\} account=\{account\} authBridge=\{authBridge\}/);
});

test("explicit presentation modes distinguish all local auth and backend acceptance combinations", () => {
  for (const accountAuthenticated of [false, true]) {
    for (const isSignedIn of [false, true]) {
      assert.equal(resolveMobileSoloMode({ isLoaded: false, isSignedIn, accountAuthenticated }), "pending-auth");
    }
    assert.equal(resolveMobileSoloMode({ isLoaded: true, isSignedIn: false, accountAuthenticated }), "guest");
  }
  assert.equal(resolveMobileSoloMode({ isLoaded: true, isSignedIn: true, accountAuthenticated: false }), "account-unavailable");
  assert.equal(resolveMobileSoloMode({ isLoaded: true, isSignedIn: true, accountAuthenticated: true }), "account");
});

test("the actual Home fallback keeps public browsing but never shows guest progress while auth/account is pending", () => {
  const home = declaration("TodayDashboard");
  const branch = home.body!.statements.find((statement): statement is ts.IfStatement => ts.isIfStatement(statement) && statement.expression.getText(app) === "!signedIn");
  assert.ok(branch, "locate the actual Home fallback branch");
  const scope = { ...components, ...bindings(), bootstrap: {}, onOpenChallengeDetail: noop, onSelectTab: noop, onAccountUpdated: noop, handleSignIn: noop };
  const declarations = selectedDeclarations("TodayDashboard", ["soloMode", "signedIn"]);
  const render = (authBridge: ReturnType<typeof bridge>, account: unknown, wideHome: boolean) => execute<Element>(`${declarations}\n${branch.getText(app)}\nreturn null;`, { ...scope, authBridge, account, wideHome });
  for (const wideHome of [false, true]) {
    assert.equal(hasComponent(render(bridge(true, false), signedOutAccount, wideHome), "GuestSoloSummary"), true);
    for (const [auth, account] of [[bridge(false, false), null], [bridge(false, true), signedInAccount], [bridge(true, true), signedOutAccount]] as const) {
      const pending = render(auth, account, wideHome);
      assert.equal(hasComponent(pending, "GuestSoloSummary"), false);
      assert.equal(hasComponent(pending, "SoloAccountPendingPanel"), true);
      assert.equal(hasComponent(pending, "Pressable"), true, "public browse actions stay available");
    }
    assert.equal(render(bridge(true, true), signedInAccount, wideHome), null, "accepted accounts continue through the existing account branch");
  }
});

function selectedDeclarations(name: string, wanted: string[]) {
  return declaration(name).body!.statements.filter((statement): statement is ts.VariableStatement => ts.isVariableStatement(statement) && statement.declarationList.declarations.some((item) => ts.isIdentifier(item.name) && wanted.includes(item.name.text))).map((statement) => statement.getText(app)).join("\n");
}

test("the actual Quest Board and Trophy projections do not substitute local completion or active IDs for an unavailable account", () => {
  const scope = { ...bindings(), guest };
  const quests = selectedDeclarations("QuestBoardDashboard", ["soloMode", "signedIn", "guest", "completedIds", "activeId"]);
  const trophies = selectedDeclarations("CoatBoardDashboard", ["soloMode", "signedIn", "guest", "completedQuests", "earnedIds"]);
  const project = (authBridge: ReturnType<typeof bridge>, account: unknown) => ({
    quest: execute<{ completed: string[]; active: string | null }>(`${quests}\nreturn {completed: [...completedIds], active: activeId};`, { ...scope, authBridge, account }),
    trophy: execute<string[]>(`${trophies}\nreturn [...earnedIds];`, { ...scope, authBridge, account }),
  });
  const states = [
    [bridge(true, false), signedOutAccount, { quest: { completed: ["guest-completed"], active: "guest-active" }, trophy: ["guest-completed"] }],
    [bridge(false, false), null, { quest: { completed: [], active: null }, trophy: [] }],
    [bridge(false, true), signedInAccount, { quest: { completed: [], active: null }, trophy: [] }],
    [bridge(true, true), signedOutAccount, { quest: { completed: [], active: null }, trophy: [] }],
    [bridge(true, true), signedInAccount, { quest: { completed: ["account-completed"], active: "account-active" }, trophy: ["account-completed"] }],
    [bridge(true, false), signedOutAccount, { quest: { completed: ["guest-completed"], active: "guest-active" }, trophy: ["guest-completed"] }],
  ] as const;
  for (const [auth, account, expected] of states) assert.deepEqual(project(auth, account), expected);
  assert.match(syntax("ActiveScreen"), /<CoatBoardDashboard\b[^>]*authBridge=\{authBridge\}/);
  assert.match(syntax("MobileShell"), /<ActiveScreen\b[\s\S]*?account=\{displayAccount\}\s+soloAccount=\{shell.account\}/, "development display preview must never stand in for the genuine backend account in Solo admission");
  for (const component of ["TodayDashboard", "QuestBoardDashboard", "CoatBoardDashboard"]) {
    assert.match(syntax("ActiveScreen"), new RegExp(`<${component}\\b[^>]*account=\\{soloAccount\\}`));
  }
  assert.match(syntax("QuestBoardDashboard"), /<SoloAccountPendingPanel\b/);
  assert.match(syntax("CoatBoardDashboard"), /<SoloAccountPendingPanel\b/);
});

test("the actual neutral panel reuses retry and account controls only after local auth has resolved", () => {
  const events: string[] = [];
  const render = (authPending: boolean) => execute<Element>(`${syntax("SoloAccountPendingPanel")}\nreturn SoloAccountPendingPanel({authPending, onRetry, onOpenAccount});`, {
    ...components, authPending, onRetry: () => { events.push("retry"); }, onOpenAccount: () => { events.push("account"); },
  });
  assert.equal(hasComponent(render(true), "Pressable"), false);
  function actions(node: unknown): Element[] {
    if (Array.isArray(node)) return node.flatMap(actions);
    if (!node || typeof node !== "object" || !("type" in node)) return [];
    const element = node as Element;
    return [...(element.type === "Pressable" ? [element] : []), ...element.children.flatMap(actions)];
  }
  const controls = actions(render(false));
  assert.deepEqual(controls.map((control) => control.props?.accessibilityLabel), ["Retry account details", "Open account controls"]);
  for (const control of controls) (control.props?.onPress as () => void)();
  assert.deepEqual(events, ["retry", "account"]);
});

test("a former guest detail cannot start a new local mutation after its admission view unmounts", async () => {
  const guestSourceText = readFileSync(new URL("../apps/mobile/src/guest/GuestSoloUI.tsx", import.meta.url), "utf8");
  const guestSource = ts.createSourceFile("GuestSoloUI.tsx", guestSourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const card = guestSource.statements.find((statement): statement is ts.FunctionDeclaration => ts.isFunctionDeclaration(statement) && statement.name?.text === "GuestOfficialSoloCard");
  assert.ok(card?.body);
  const action = card.body.statements.find((statement): statement is ts.FunctionDeclaration => ts.isFunctionDeclaration(statement) && statement.name?.text === "action");
  assert.ok(action);
  const events: string[] = [];
  const mount = { current: false };
  const store = { start: async () => { events.push("start"); }, reset: async () => { events.push("reset"); }, deactivate: async () => { events.push("deactivate"); }, check: async () => { events.push("check"); } };
  const scope = { mount, store, busy: false, challenge: { id: "official" }, provider: "lichess", username: "local-player", game: "abcdefgh", setBusy: noop, setFailure: noop, checkPublicProof: noop };
  const run = (kind: string) => execute<Promise<void>>(`${action.getText(guestSource)}\nreturn action(kind);`, { ...scope, kind });
  for (const kind of ["start", "reset", "deactivate", "check"]) await run(kind);
  assert.deepEqual(events, [], "a stale native confirmation or callback must not begin a new guest mutation");
  mount.current = true;
  await run("start");
  assert.deepEqual(events, ["start"]);
  assert.match(card.getText(guestSource), /useLayoutEffect\(\(\) => \{\s*mount.current = true;\s*return \(\) => \{ mount.current = false; \};/);
});
