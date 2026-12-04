import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";
import * as forms from "../src/lib/mobile-create-forms";
import * as localDrafts from "../src/lib/local-custom-drafts";

// Render the actual client component with a small deterministic hook fixture,
// so the in-flight response can be held without a browser or external API.
const source = readFileSync(new URL("../src/components/mobile-custom-create-form.tsx", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.CommonJS,
  jsx: ts.JsxEmit.ReactJSX,
  esModuleInterop: true,
} }).outputText;
const instantiate = new Function("require", "exports", "window", "fetch", `${compiled}\nreturn exports.default;`);

type Element = React.ReactElement<Record<string, unknown>>;
type MockResponse = { ok: boolean; status: number; json(): Promise<unknown> };
const response = (ok: boolean, status: number, value: unknown): MockResponse => ({ ok, status, json: async () => value });

function elements(node: React.ReactNode): Element[] {
  if (!React.isValidElement<Record<string, unknown>>(node)) return [];
  return [node, ...React.Children.toArray(node.props.children as React.ReactNode).flatMap(elements)];
}

function fixture(initialQuest: forms.CustomEditQuestInput | null = null) {
  let cursor = 0;
  let hydrated = true;
  let navigationFails = false;
  const slots: unknown[] = [];
  const useRef = <T>(initial: T) => {
    const index = cursor++;
    if (!(index in slots)) slots[index] = { current: initial };
    return slots[index] as { current: T };
  };
  const useState = <T>(initial: T) => {
    const index = cursor++;
    if (!(index in slots)) slots[index] = initial;
    return [slots[index], (value: T | ((current: T) => T)) => {
      slots[index] = typeof value === "function" ? (value as (current: T) => T)(slots[index] as T) : value;
    }];
  };
  const modules: Record<string, unknown> = {
    react: { useRef, useState, useCallback: (callback: unknown) => callback, useEffect: () => undefined, useSyncExternalStore: () => hydrated },
    "react/jsx-runtime": jsxRuntime,
    "next/image": () => null,
    "@/components/accessible-modal-dialog": () => null,
    "@/lib/mobile-create-forms": forms,
    "@/lib/local-custom-drafts": localDrafts,
  };
  const requests: Record<string, unknown>[] = [];
  const destinations: string[] = [];
  const pending: Array<(value: MockResponse) => void> = [];
  const Component = instantiate(
    (name: string) => { assert.ok(name in modules, name); return modules[name]; }, {},
    { location: { assign: (destination: string) => {
      destinations.push(destination);
      if (navigationFails) throw new Error("local navigation fixture");
    } } },
    (url: string, options: { method: string; body: string }) => {
      assert.equal(url, "/api/mobile/custom-quests");
      assert.equal(options.method, "POST");
      requests.push(JSON.parse(options.body));
      return new Promise<MockResponse>((resolve) => pending.push(resolve));
    },
  ) as (props: { signedIn: boolean; initialQuest: forms.CustomEditQuestInput | null }) => Element;
  return {
    render() { cursor = 0; return Component({ signedIn: true, initialQuest }); },
    setHydrated(value: boolean) { hydrated = value; }, failNavigation() { navigationFails = true; }, requests, destinations, pending,
  };
}

function field(form: Element, label: string) {
  const control = elements(form).find((element) => element.props["aria-label"] === label);
  assert.ok(control, `Missing ${label}`);
  return control;
}

function gate(form: Element, disabled: boolean) {
  const fieldset = elements(form).find((element) => element.type === "fieldset");
  assert.ok(fieldset);
  assert.equal(fieldset.props.className, "sqc-hydration-gate");
  assert.equal(fieldset.props.disabled, disabled);
  const isControl = (element: Element) => ["button", "input", "textarea", "select"].includes(String(element.type));
  assert.deepEqual(elements(fieldset).filter(isControl), elements(form).filter(isControl), "Every builder control must be inside the native disabled fieldset");
}

function change(form: Element, label: string, value: string) {
  (field(form, label).props.onChange as (event: { target: { value: string } }) => void)({ target: { value } });
}

function submit(form: Element) {
  return (form.props.onSubmit as (event: { preventDefault(): void }) => Promise<void>)({ preventDefault() {} });
}

test("pre-hydration and pending Custom Solo saves lock every field, then a refused save unlocks the unchanged draft for retry", async () => {
  const original: forms.CustomEditQuestInput = {
    id: "custom-pending-fixture", title: "Original", summary: "Original goal", visibility: "private", lifecycle: "published",
    config: JSON.stringify({ version: 2, logic: "all", blocks: [{ type: "gameResult", result: "win" }] }),
  };
  const harness = fixture(original);
  harness.setHydrated(false);
  gate(harness.render(), true);
  await submit(harness.render());
  assert.equal(harness.requests.length, 0);
  harness.setHydrated(true);
  gate(harness.render(), false);

  change(harness.render(), "Side Quest name", "Edited challenge");
  change(harness.render(), "Description or goal", "Finish with a draw");
  change(harness.render(), "Condition 1", "draw");
  const form = harness.render();
  const run = submit(form);
  gate(harness.render(), true);
  await submit(form);
  assert.equal(harness.requests.length, 1, "Immediate re-entry must not send a second mutation");
  const sent = harness.requests[0];
  assert.equal(sent.title, "Edited challenge");
  assert.equal(sent.summary, "Finish with a draw");
  assert.equal(sent.id, original.id);
  assert.deepEqual(JSON.parse(String(sent.config)).blocks, [{ type: "gameResult", result: "draw" }]);

  harness.pending.shift()!(response(false, 503, null));
  await run;
  const recoverable = harness.render();
  gate(recoverable, false);
  assert.equal(field(recoverable, "Side Quest name").props.value, sent.title);
  assert.equal(field(recoverable, "Description or goal").props.value, sent.summary);
  assert.equal(field(recoverable, "Condition 1").props.value, "draw");
  assert.equal(field(recoverable, "Save state").props.value, "published");
  assert.ok(elements(recoverable).some((element) => element.props.role === "alert" && String(element.props.children).includes("Could not publish Side Quest")));
  assert.deepEqual(harness.destinations, []);

  change(recoverable, "Side Quest name", "Retried challenge");
  const retry = submit(harness.render());
  gate(harness.render(), true);
  assert.equal(harness.requests.length, 2);
  assert.equal(harness.requests[1].title, "Retried challenge");
  harness.pending.shift()!(response(true, 200, { ok: true, customQuest: { id: original.id } }));
  await retry;
  assert.deepEqual(harness.destinations, [`/custom-side-quests?updated=${original.id}`]);
  const confirmed = harness.render();
  gate(confirmed, true);
  assert.ok(elements(confirmed).some((element) => element.type === "button" && element.props.type === "submit" && element.props.children === "Saved"));
  assert.equal(elements(confirmed).find((element) => element.type === "a")?.props.href, `/custom-side-quests?updated=${original.id}`);
  await submit(confirmed);
  assert.equal(harness.requests.length, 2);
});

test("interrupted Custom Solo creation unlocks the submitted draft without navigating", async () => {
  const harness = fixture();
  change(harness.render(), "Side Quest name", "New private draft");
  change(harness.render(), "Save state", "draft");
  const run = submit(harness.render());
  gate(harness.render(), true);
  harness.pending.shift()!({ ok: true, status: 200, json: async () => { throw new Error("interrupted JSON fixture"); } });
  await run;
  const recovered = harness.render();
  gate(recovered, false);
  assert.equal(field(recovered, "Side Quest name").props.value, "New private draft");
  assert.equal(field(recovered, "Save state").props.value, "draft");
  assert.deepEqual(harness.destinations, []);
  assert.ok(elements(recovered).some((element) => element.props.role === "alert" && String(element.props.children).includes("Could not save draft")));
});

test("acknowledged Custom Solo creation stays saved if navigation throws and offers its exact library link without a duplicate save", async () => {
  const harness = fixture();
  harness.failNavigation();
  change(harness.render(), "Side Quest name", "Confirmed draft");
  change(harness.render(), "Save state", "draft");
  const run = submit(harness.render());
  const id = "custom-confirmed-draft";
  harness.pending.shift()!(response(true, 200, { ok: true, customQuest: { id } }));
  await run;
  const saved = harness.render();
  gate(saved, true);
  assert.ok(elements(saved).some((element) => element.type === "button" && element.props.type === "submit" && element.props.children === "Saved"));
  assert.ok(elements(saved).some((element) => element.props.role === "status"));
  const fallback = elements(saved).find((element) => element.type === "a");
  assert.equal(fallback?.props.href, `/custom-side-quests?saved=${id}`);
  assert.ok(!elements(saved).some((element) => element.props.role === "alert"));
  await submit(saved);
  assert.equal(harness.requests.length, 1);
});
