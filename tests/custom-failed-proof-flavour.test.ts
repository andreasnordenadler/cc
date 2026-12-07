import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CustomSideQuestProofControls from "../src/components/custom-side-quest-proof-controls";

const flavour = /The quest goblin hasn’t stamped this one yet\./;
const receipt = {
  status: "failed",
  summary: "The result condition was not met.",
  checkedAt: "2026-12-07T08:00:00.000Z",
  failureLabel: "Game result",
  failureExplanation: "The saved rule required a win, but this finished game was a draw.",
  finalPositionFen: "8/8/8/8/8/8/4K3/7k w - - 0 1",
  lastMoveSan: "Kh1",
};

function render(overrides: Partial<React.ComponentProps<typeof CustomSideQuestProofControls>> = {}) {
  return renderToStaticMarkup(React.createElement(CustomSideQuestProofControls, {
    questId: "custom-fixture", active: true, playable: true, latestAttempt: receipt, ...overrides,
  }));
}

test("a settled nonpassing custom proof keeps its actual diagnostic, board and repeat actions alongside the aside", () => {
  const html = render();
  assert.match(html, /<h3>Game result<\/h3>/);
  assert.match(html, /The result condition was not met\./);
  assert.match(html, /The saved rule required a win, but this finished game was a draw\./);
  assert.match(html, flavour);
  assert.match(html, /aria-label="Latest checked proof chess board"/);
  assert.match(html, /Check my latest game/);
  assert.match(html, /Submit game\/link/);
});

test("pending, passed, errors and undiagnosed receipts never get the playful line", () => {
  for (const status of ["pending", "passed", "error", "offline", "unknown"]) {
    assert.doesNotMatch(render({ latestAttempt: { ...receipt, status } }), flavour);
  }
  assert.doesNotMatch(render({ latestAttempt: { ...receipt, failureExplanation: "" } }), flavour);
  assert.doesNotMatch(render({ latestAttempt: { ...receipt, failureLabel: undefined } }), flavour);
});

test("completed and inactive quests, or the absence of a receipt, never show the aside", () => {
  assert.doesNotMatch(render({ completed: true }), flavour);
  assert.doesNotMatch(render({ active: false }), flavour);
  assert.doesNotMatch(render({ latestAttempt: null }), flavour);
});
