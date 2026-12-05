import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { AccountDeletedGuidance } from "../src/components/delete-account-control";
import { finalizeMobileAccountDeletion } from "../apps/mobile/src/account/finalizeMobileAccountDeletion";

const APPLE_HELP = "https://support.apple.com/en-us/102571";
const CONFIRMATION = "DELETE MY ACCOUNT";

function functionIn(source: ts.SourceFile, statements: readonly ts.Statement[], name: string) {
  const result = statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(result?.body, `${source.fileName}: ${name}`);
  return result;
}

function extractHandler(filename: string, sourcePath: string, componentName: string, handlerName: string) {
  const source = ts.createSourceFile(filename, readFileSync(new URL(sourcePath, import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const component = functionIn(source, source.statements, componentName);
  const handler = functionIn(source, component.body!.statements, handlerName);
  const compiled = ts.transpileModule(handler.getText(source), { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
  return { component: component.getText(source), compiled };
}

const web = extractHandler("delete-account-control.tsx", "../src/components/delete-account-control.tsx", "DeleteAccountControl", "deleteAccount");
const mobile = extractHandler("App.tsx", "../apps/mobile/App.tsx", "AccountTrackerDashboard", "handleDeleteAccount");

function webFixture(payload: unknown, status: number = 200) {
  let busy = false, deleted = false, error: string | null = null, confirmation = CONFIRMATION;
  const requests: { input: string; init: RequestInit }[] = [];
  const deps = {
    confirmation, CONFIRMATION, busy,
    setBusy: (value: boolean) => { busy = value; }, setError: (value: string | null) => { error = value; },
    setDeleted: (value: boolean) => { deleted = value; }, setConfirmation: (value: string) => { confirmation = value; },
    fetch: async (input: string, init: RequestInit) => { requests.push({ input, init }); return Response.json(payload, { status }); },
  };
  const run = new Function(...Object.keys(deps), `${web.compiled}\nreturn deleteAccount;`)(...Object.values(deps)) as () => Promise<void>;
  return { run, requests, state: () => ({ busy, deleted, error, confirmation }) };
}

test("web deletion displays the manual Apple instructions only after an exact acknowledged deletion", async () => {
  const f = webFixture({ ok: true, code: "account_deleted", message: "fixture deleted" });
  await f.run();
  assert.equal(f.requests.length, 1);
  assert.equal(f.requests[0].input, "/api/account");
  assert.equal(f.requests[0].init.method, "DELETE");
  assert.deepEqual(JSON.parse(String(f.requests[0].init.body)), { confirmation: CONFIRMATION });
  assert.deepEqual(f.state(), { busy: true, deleted: true, error: null, confirmation: "" });
  assert.match(web.component, /deleted\s*\?\s*\(\s*<AccountDeletedGuidance onContinue=\{\(\) => window\.location\.assign\("\/\?accountDeleted=1"\)\}/);
  const markup = renderToStaticMarkup(React.createElement(AccountDeletedGuidance, { onContinue: () => undefined }));
  assert.match(markup, /role="status">Your Side Quest Chess account was deleted/);
  assert.match(markup, /If you used Sign in with Apple, we did not automatically revoke/);
  assert.match(markup, /Settings → your name on iPhone or iPad/);
  assert.match(markup, /This is separate from account deletion/);
  assert.match(markup, /href="https:\/\/support\.apple\.com\/en-us\/102571" target="_blank" rel="noopener noreferrer"/);
  assert.match(markup, />Return to Home</);
});

test("web refusal or an invalid 2xx acknowledgement does not report deletion or offer post-deletion guidance", async () => {
  for (const [payload, status] of [[{ ok: false, message: "fixture refusal" }, 503], [null, 200], [{ ok: true }, 200], [{ ok: false, code: "account_deleted" }, 200]] as const) {
    const f = webFixture(payload, status);
    await f.run();
    assert.equal(f.requests.length, 1);
    assert.equal(f.state().deleted, false);
    assert.equal(f.state().busy, false);
    assert.equal(f.state().confirmation, CONFIRMATION);
    assert.match(f.state().error ?? "", status === 503 ? /fixture refusal/ : /could not be confirmed/);
  }
});

type AlertButton = { text: string; onPress?: () => void };

function mobileFixture({ failDeletion = false, failSignOut = false, failLink = false } = {}) {
  const alerts: { title: string; message: string; buttons?: AlertButton[] }[] = [];
  const links: string[] = [];
  const events: string[] = [];
  let deleting = false;
  const deps = {
    deleteConfirmation: CONFIRMATION, deletingAccount: false, setDeletingAccount: (next: boolean) => { deleting = next; },
    authBridge: { getSessionToken: async () => "fixture-only", signOut: async () => { events.push("signed out"); if (failSignOut) throw new Error("fixture signout failure"); } },
    finalizeMobileAccountDeletion,
    deleteMobileAccount: async ({ confirmation }: { confirmation: string }) => {
      assert.equal(confirmation, CONFIRMATION); events.push("delete"); if (failDeletion) throw new Error("fixture refusal");
    },
    setDeleteConfirmation: () => { events.push("clear confirmation"); }, setShowDeleteAccount: () => { events.push("close form"); },
    Alert: { alert: (title: string, message: string, buttons?: AlertButton[]) => alerts.push({ title, message, buttons }) },
    Linking: { openURL: async (url: string) => { links.push(url); if (failLink) throw new Error("fixture link failure"); } },
    onSelectTab: (tab: string) => { events.push(tab); },
  };
  const run = new Function(...Object.keys(deps), `${mobile.compiled}\nreturn handleDeleteAccount;`)(...Object.values(deps)) as () => Promise<void>;
  return { run, alerts, links, events, deleting: () => deleting };
}

test("native successful deletion offers conditional Apple help without contacting Apple or blocking account deletion", async () => {
  for (const failSignOut of [false, true]) {
    const f = mobileFixture({ failSignOut });
    await f.run();
    assert.deepEqual(f.events, ["delete", "signed out", "clear confirmation", "close form", "home"]);
    assert.equal(f.deleting(), false);
    assert.equal(f.alerts[0].title, "Account deleted");
    assert.match(f.alerts[0].message, failSignOut ? /Sign-out cleanup did not finish/ : /you have been signed out/);
    assert.match(f.alerts[0].message, /If you used Sign in with Apple, we did not automatically revoke/);
    assert.match(f.alerts[0].message, /This is separate from account deletion/);
    assert.deepEqual(f.links, []);
    f.alerts[0].buttons!.find(button => button.text === "OK")?.onPress?.();
    assert.deepEqual(f.links, []);
    f.alerts[0].buttons!.find(button => button.text === "Apple’s instructions")?.onPress?.();
    assert.deepEqual(f.links, [APPLE_HELP]);
  }
});

test("native refusal doesn't report success or ask for revocation; explicit Apple help failure preserves a manual URL", async () => {
  const refused = mobileFixture({ failDeletion: true });
  await refused.run();
  assert.deepEqual(refused.events, ["delete"]);
  assert.equal(refused.alerts[0].title, "Account deletion not confirmed");
  assert.doesNotMatch(refused.alerts[0].message, /Sign in with Apple/);
  assert.equal(refused.alerts[0].buttons, undefined);
  assert.deepEqual(refused.links, []);

  const failedLink = mobileFixture({ failLink: true });
  await failedLink.run();
  failedLink.alerts[0].buttons!.find(button => button.text === "Apple’s instructions")?.onPress?.();
  await Promise.resolve();
  assert.deepEqual(failedLink.links, [APPLE_HELP]);
  assert.match(failedLink.alerts[1].message, /https:\/\/support\.apple\.com\/en-us\/102571/);
});
