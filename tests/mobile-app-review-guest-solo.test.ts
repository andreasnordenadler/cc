import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Source-wiring regression for Apple's 5.1.1(v) finding, not device acceptance.
// The behavioral guest start/check/persistence tests must accompany the repair.
const app = readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
const start = app.indexOf("function SelectedQuestDetailCard(");
assert.notEqual(start, -1, "locate the real official Solo detail component");
const following = app.indexOf("\nfunction ", start + 1);
const detail = app.slice(start, following === -1 ? app.length : following);

test("official Solo detail routes guests to an independent local lifecycle, not a fake authenticated account", () => {
  assert.match(detail, /GuestOfficialSoloCard/);
  assert.match(app, /GuestSoloProvider/);
  const guestUI = readFileSync(new URL("../apps/mobile/src/guest/GuestSoloUI.tsx", import.meta.url), "utf8");
  for (const method of ["start", "check", "deactivate", "reset"]) assert.match(guestUI, new RegExp(`store\\.${method}\\(`));
  assert.doesNotMatch(guestUI, /getSessionToken|runMobileQuestAction|authenticated:\s*true/);
});

test("guest Home exposes each unlocked local Coat of Arms without account registration", () => {
  const guestUI = readFileSync(new URL("../apps/mobile/src/guest/GuestSoloUI.tsx", import.meta.url), "utf8");
  const summary = guestUI.slice(guestUI.indexOf("export function GuestSoloSummary("), guestUI.indexOf("export function GuestOfficialSoloCard("));
  assert.match(summary, /Local Trophy Cabinet/, "Completed guest progress needs a discoverable local collection, not just a count.");
  assert.match(summary, /projectGuestSoloCatalogueProgress\(state, bootstrap\.challenges\)/);
  assert.match(summary, /unlocked\.map\(challenge =>/);
  assert.match(summary, /View \$\{challenge\.title\} local Coat of Arms/);
  assert.match(summary, /onOpen\(challenge\.id\)/);
});

test("guest Home Continue and Trophy actions request the exact detail modal, not only catalogue selection", () => {
  const homeStart = app.indexOf("function TodayDashboard(");
  const homeEnd = app.indexOf("\nfunction ", homeStart + 1);
  const home = app.slice(homeStart, homeEnd);
  assert.match(home, /<GuestSoloSummary bootstrap=\{bootstrap\} onOpen=\{onOpenChallengeDetail\}/,
    "The native Trophy button must open the earned quest detail instead of dropping the player in the catalogue.");
  assert.match(app, /<TodayDashboard[^>]*onOpenChallengeDetail=\{onOpenChallengeDetail\}/);
});

test("pending active guest detail opens the guest modal rather than the account-only current-quest modal", () => {
  const effectStart = app.indexOf("  useEffect(() => {\n    if (!pendingCompletedDetailId && !pendingSideQuestDetailId) return;");
  assert.notEqual(effectStart, -1);
  const effectEnd = app.indexOf("\n  }, [", effectStart);
  const body = app.slice(effectStart + "  useEffect(() => {".length, effectEnd);
  function open(signedIn: object | null) {
    const observed = { detail: null as string | null, current: false, completed: null as string | null, consumed: 0 };
    const run = new Function("pendingCompletedDetailId", "pendingSideQuestDetailId", "activeId", "signedIn", "setDetailChallengeId", "setCurrentDetailOpen", "setCompletedDetailId", "onConsumePendingQuestOpen", "setTimeout", "clearTimeout", body);
    run(null, "any-game", "any-game", signedIn,
      (value: string | null) => { observed.detail = value; },
      (value: boolean) => { observed.current = value; },
      (value: string | null) => { observed.completed = value; },
      () => { observed.consumed += 1; }, (callback: () => void) => { callback(); return 1; }, () => {});
    return observed;
  }
  assert.deepEqual(open(null), { detail: "any-game", current: false, completed: null, consumed: 1 },
    "Guest active/completed quests have no signed-in current-quest modal; open the actual guest detail.");
  assert.deepEqual(open({ authenticated: true }), { detail: null, current: true, completed: null, consumed: 1 },
    "Keep the existing signed-in current quest behavior.");
});

test("official Solo detail does not tell guests registration is required to start", () => {
  assert.doesNotMatch(detail, /"Sign in to start this Side Quest\."/,
    "Guests need a real local Solo start path; account sync may stay optional.");
});

test("official Solo lifecycle does not unconditionally reject every guest action", () => {
  assert.doesNotMatch(detail,
    /if \(!authenticated \|\| !authBridge\.isSignedIn\)\s*\{\s*setActionState\(\{ busy: false, message: null, error: "Sign in first to save quest progress\." \}\);\s*return;/,
    "Do not remove auth from account APIs: route guest Solo through a separately tested local-progress path.");
});
