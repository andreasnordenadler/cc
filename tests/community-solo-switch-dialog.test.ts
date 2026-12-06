import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

import { CommunitySoloPickControls } from "../src/components/community-solo-pick-control";
import AccessibleModalDialog from "../src/components/accessible-modal-dialog";
import { getCommunitySoloDetailHref, getCommunitySoloPickState } from "../src/lib/mobile-web-parity-actions";

type Element = React.ReactElement<{
  children?: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  onDismiss?: () => void;
  returnFocusRef?: unknown;
  "data-dialog-initial-focus"?: boolean;
}>;

function text(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (!React.isValidElement(node)) return "";
  return React.Children.toArray((node as Element).props.children).map(text).join("");
}

function find(node: React.ReactNode, predicate: (element: Element) => boolean): Element | null {
  if (!React.isValidElement(node)) return null;
  const element = node as Element;
  if (predicate(element)) return element;
  for (const child of React.Children.toArray(element.props.children)) {
    const match = find(child, predicate);
    if (match) return match;
  }
  return null;
}

function button(node: React.ReactNode, label: string) {
  const match = find(node, (element) => element.type === "button" && text(element) === label);
  assert.ok(match?.props.onClick, `missing ${label} button`);
  return match.props;
}

test("another active Community Solo quest opens a confirmation; cancellation never dispatches a pick", () => {
  let opened = 0;
  let dismissed = 0;
  let picked = 0;
  const props = {
    state: getCommunitySoloPickState({ questId: "new-quest", activeQuestId: "active-quest", signedIn: true }),
    busy: false,
    error: "",
    isConfirming: false,
    onPick: () => { picked += 1; },
    onOpen: () => { opened += 1; },
    onDismiss: () => { dismissed += 1; },
    openerRef: { current: null },
    dialogId: "community-switch-fixture",
  };

  const closed = CommunitySoloPickControls(props);
  assert.equal(find(closed, (element) => element.type === AccessibleModalDialog), null);
  button(closed, "Pick this Side Quest").onClick?.();
  assert.deepEqual({ opened, dismissed, picked }, { opened: 1, dismissed: 0, picked: 0 });

  const open = CommunitySoloPickControls({ ...props, isConfirming: true });
  const dialog = find(open, (element) => element.type === AccessibleModalDialog);
  assert.ok(dialog);
  assert.equal(dialog.props.returnFocusRef, props.openerRef);
  const markup = renderToStaticMarkup(open);
  assert.match(markup, /role="dialog"/);
  assert.match(markup, /aria-labelledby="community-switch-fixture-title"/);
  assert.match(markup, /aria-describedby="community-switch-fixture-copy"/);
  assert.match(markup, />Replace your current Side Quest\?</);
  assert.match(markup, /changes which rules Side Quest Chess checks after your next public game/);
  const keep = button(open, "Keep current Side Quest");
  assert.equal(keep["data-dialog-initial-focus"], true);
  keep.onClick?.();
  dialog.props.onDismiss?.();
  assert.deepEqual({ opened, dismissed, picked }, { opened: 1, dismissed: 2, picked: 0 });
  button(open, "Switch Side Quest").onClick?.();
  assert.deepEqual({ opened, dismissed, picked }, { opened: 1, dismissed: 2, picked: 1 });

  const firstQuest = CommunitySoloPickControls({ ...props, state: getCommunitySoloPickState({ questId: "new-quest", signedIn: true }) });
  button(firstQuest, "Pick this Side Quest").onClick?.();
  assert.equal(picked, 2);
  assert.equal(opened, 1);
});

test("pending replacement cannot be dismissed or repeated and failures remain inside the dialog for manual retry", () => {
  let dismissed = 0;
  const props = {
    state: getCommunitySoloPickState({ questId: "new-quest", activeQuestId: "active-quest", signedIn: true }),
    busy: true,
    error: "",
    isConfirming: true,
    onPick: () => undefined,
    onOpen: () => undefined,
    onDismiss: () => { dismissed += 1; },
    openerRef: { current: null },
    dialogId: "community-switch-fixture",
  };
  const pending = CommunitySoloPickControls(props);
  assert.equal(button(pending, "Picking…").disabled, true);
  assert.equal(button(pending, "Keep current Side Quest").disabled, true);
  assert.equal(button(pending, "Switching…").disabled, true);
  const dialog = find(pending, (element) => element.type === AccessibleModalDialog);
  assert.ok(dialog?.props.onDismiss);
  dialog.props.onDismiss();
  assert.equal(dismissed, 0);

  const failure = CommunitySoloPickControls({ ...props, busy: false, error: "Could not pick this Side Quest." });
  const failureDialog = find(failure, (element) => element.type === AccessibleModalDialog);
  assert.ok(failureDialog);
  assert.match(renderToStaticMarkup(failureDialog), /role="alert">Could not pick this Side Quest\./);
  assert.equal(button(failure, "Switch Side Quest").disabled, false);
  assert.equal(button(failure, "Keep current Side Quest").disabled, false);
});

// Exercise the actual request handler with synthetic dependencies (no server).
const source = ts.createSourceFile("community-solo-pick-control.tsx", readFileSync(new URL("../src/components/community-solo-pick-control.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const component = source.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === "CommunitySoloPickControl");
assert.ok(component?.body);
const handler = component.body.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === "pick");
assert.ok(handler);
const compiled = ts.transpileModule(handler.getText(source), { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
const createHandler = new Function("state", "isConfirming", "pickInFlightRef", "setBusy", "setError", "questId", "detailHref", "fetch", "window", "getCommunitySoloDetailHref", `${compiled}\nreturn pick;`);

function fixture(confirmed: boolean, request: typeof fetch) {
  const state = getCommunitySoloPickState({ questId: "new-quest", activeQuestId: "active-quest", signedIn: true });
  const inFlight = { current: false };
  let busy = false;
  let error = "";
  const window = { location: { href: "/previous" } };
  const destination = "/challenges/community/new-quest?returnTo=%2Fcommunity-side-quests";
  const pick = createHandler(state, confirmed, inFlight, (value: boolean) => { busy = value; }, (value: string) => { error = value; }, "new-quest", destination, request, window, getCommunitySoloDetailHref) as () => Promise<void>;
  return { pick, inFlight, window, destination, get busy() { return busy; }, get error() { return error; } };
}

test("actual replacement handler sends no unconfirmed request and accepts only one concurrent confirmed pick", async () => {
  const requests: { path: unknown; init?: RequestInit }[] = [];
  let resolve!: (response: Response) => void;
  const response = new Promise<Response>((complete) => { resolve = complete; });
  const fetchFixture = (async (path, init) => { requests.push({ path, init }); return response; }) as typeof fetch;
  await fixture(false, fetchFixture).pick();
  assert.equal(requests.length, 0);

  const confirmed = fixture(true, fetchFixture);
  const pending = confirmed.pick();
  await confirmed.pick();
  assert.equal(confirmed.busy, true);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].path, "/api/mobile/quest");
  assert.equal(requests[0].init?.method, "POST");
  assert.deepEqual(JSON.parse(String(requests[0].init?.body)), { action: "start", challengeId: "new-quest" });
  resolve(new Response(JSON.stringify({ ok: true })));
  await pending;
  assert.equal(confirmed.window.location.href, confirmed.destination);
  await confirmed.pick();
  assert.equal(requests.length, 1);
});

test("actual replacement handler retains an error and unlocks only for an explicit retry", async () => {
  let requests = 0;
  const fetchFixture = (async () => ++requests === 1
    ? new Response(JSON.stringify({ message: "Try again fixture." }), { status: 400 })
    : new Response(JSON.stringify({ ok: true }))) as typeof fetch;
  const confirmed = fixture(true, fetchFixture);
  await confirmed.pick();
  assert.equal(requests, 1);
  assert.equal(confirmed.busy, false);
  assert.equal(confirmed.error, "Try again fixture.");
  assert.equal(confirmed.inFlight.current, false);
  assert.equal(confirmed.window.location.href, "/previous");
  await confirmed.pick();
  assert.equal(requests, 2);
  assert.equal(confirmed.error, "");
  assert.equal(confirmed.window.location.href, confirmed.destination);
});
