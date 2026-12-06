import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createModalProofFeedbackSession } from "../apps/mobile/src/accessibility/modalProofFeedbackSession";

const passed = { busy: false, message: "Your game qualified.", error: null };
const failed = { busy: false, message: null, error: "Could not check the game." };

test("each fresh iOS modal check announces exactly its terminal result", () => {
  const session = createModalProofFeedbackSession();
  session.open();
  for (const result of [passed, failed, passed]) {
    const token = session.begin();
    assert.ok(token);
    assert.equal(session.begin(), null, "duplicate presses while checking cannot begin another announcement");
    assert.deepEqual(session.complete(token, "ios", result), {
      message: result.error ?? result.message,
      options: { queue: true },
    });
    assert.equal(session.complete(token, "ios", result), null);
  }
});

test("closed or replaced modal and non-terminal results never queue iOS announcements", () => {
  const session = createModalProofFeedbackSession();
  assert.equal(session.begin(), null);
  session.open();
  const original = session.begin();
  assert.ok(original);
  session.close();
  assert.equal(session.complete(original, "ios", passed), null);
  session.open();
  const fresh = session.begin();
  assert.ok(fresh);
  assert.equal(session.complete(original, "ios", passed), null);
  assert.equal(session.complete(fresh, "ios", { ...passed, busy: true }), null);
  const noResult = session.begin();
  assert.ok(noResult);
  assert.equal(session.complete(noResult, "ios", undefined), null);
  const noMessage = session.begin();
  assert.ok(noMessage);
  assert.equal(session.complete(noMessage, "ios", { busy: false, message: null, error: null }), null);
});

test("Android uses the visible live region, without queueing a JavaScript announcement", () => {
  const session = createModalProofFeedbackSession();
  session.open();
  for (const result of [passed, failed]) {
    const token = session.begin();
    assert.ok(token);
    assert.equal(session.complete(token, "android", result), null);
  }
});

test("the actual current Side Quest modal wires both manual checks and both visible feedback nodes", async () => {
  const source = await readFile(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
  const modal = source.slice(source.indexOf("function CurrentSideQuestDetailModal"), source.indexOf("function DetailRow"));
  assert.match(modal, /useLayoutEffect\(\(\) => \{\s*if \(visible && activeQuest\?\.id\) proofFeedbackSession\.open\(\);\s*return \(\) => proofFeedbackSession\.close\(\);/);
  assert.match(modal, /function onClose\(\) \{\s*proofFeedbackSession\.close\(\);\s*closeDetail\(\);/);
  assert.match(modal, /onRefresh=\{\(\) => void checkCurrentProof\(\)\}/);
  assert.match(modal, /accessibilityLabel="Check my latest game"[^>]*onPress=\{\(\) => void checkCurrentProof\(\)\}/);
  assert.match(modal, /feedback = await onRunCheck\(\);[\s\S]*proofFeedbackSession\.complete\(token, Platform\.OS, feedback\);[\s\S]*AccessibilityInfo\.announceForAccessibilityWithOptions\(announcement\.message, announcement\.options\)/);
  assert.match(modal, /<Text accessibilityRole="alert" accessibilityLiveRegion="polite"[^>]*>\{actionState\.message\}<\/Text>/);
  assert.match(modal, /<Text accessibilityRole="alert" accessibilityLiveRegion="polite"[^>]*>\{actionState\.error\}<\/Text>/);
  assert.equal((source.match(/<CurrentSideQuestDetailModal\b[\s\S]*?onRunCheck=\{runActiveCheck\}/g) ?? []).length, 2);
});
