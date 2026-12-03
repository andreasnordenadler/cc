import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHALLENGES } from "../src/lib/challenges";
import { createGuestSoloStore } from "../apps/mobile/src/guest/guestSolo";
import { projectGuestSoloCatalogueProgress } from "../apps/mobile/src/guest/guestSoloCatalogueProgress";
import { OFFLINE_MOBILE_BOOTSTRAP } from "../apps/mobile/src/data/offlineBootstrap";
import { OFFICIAL_GUEST_SOLO_IDS } from "../apps/mobile/src/guest/officialSoloIds";

const providerSource = readFileSync(new URL("../apps/mobile/src/guest/GuestSoloUI.tsx", import.meta.url), "utf8");

test("the real guest provider accepts every official Solo quest, not just offline sample cards", async () => {
  assert.doesNotMatch(providerSource, /OFFLINE_MOBILE_BOOTSTRAP\.challenges\.map/,
    "The five-card offline preview must not define the real guest-play allowlist.");
  assert.match(providerSource, /OFFICIAL_GUEST_SOLO_IDS/);
  assert.deepEqual([...OFFICIAL_GUEST_SOLO_IDS].sort(), CHALLENGES.map(c => c.id).sort(),
    "Update the native allowlist whenever the canonical official catalogue changes.");
  const disk = new Map<string, string>();
  const storage = { getItem: async (key: string) => disk.get(key) ?? null, setItem: async (key: string, value: string) => { disk.set(key, value); } };
  const store = createGuestSoloStore(storage, OFFICIAL_GUEST_SOLO_IDS);
  await store.load();
  for (const challenge of CHALLENGES) {
    await store.start(challenge.id, "lichess", "guest-player");
    assert.equal(store.snapshot().active?.challengeId, challenge.id);
    const restored = createGuestSoloStore(storage, OFFICIAL_GUEST_SOLO_IDS);
    await restored.load();
    assert.equal(restored.snapshot().active?.challengeId, challenge.id);
  }
  await assert.rejects(store.start("custom-private", "lichess", "guest-player"), /official/);
  await assert.rejects(store.start("__proto__", "lichess", "guest-player"), /official/);
});

test("the offline preview identifies saved quests and trophies whose details are unavailable without changing the ledger", async () => {
  const disk = new Map<string, string>();
  const storage = { getItem: async (key: string) => disk.get(key) ?? null, setItem: async (key: string, value: string) => { disk.set(key, value); } };
  const clock = () => new Date("2026-11-13T12:00:00Z");
  const store = createGuestSoloStore(storage, OFFICIAL_GUEST_SOLO_IDS, clock);
  await store.load();
  for (const id of ["back-rank-goblin", "finish-any-game"]) {
    await store.start(id, "lichess", "guest-player");
    await store.check(async () => ({ status: "passed", summary: "Completed local quest", gameId: "gameAAAA", startedGameAt: "2026-11-13T12:00:01Z" }));
  }
  await store.start("early-king-walk", "chesscom", "guest-player");
  const restored = createGuestSoloStore(storage, OFFICIAL_GUEST_SOLO_IDS, clock);
  await restored.load();
  const original = JSON.stringify(restored.snapshot());

  const offline = projectGuestSoloCatalogueProgress(restored.snapshot(), OFFLINE_MOBILE_BOOTSTRAP.challenges);
  assert.equal(offline.active, null);
  assert.equal(offline.activeUnavailable, true);
  assert.equal(offline.completedCount, 2);
  assert.deepEqual(offline.unlocked.map(challenge => challenge.id), ["finish-any-game"]);
  assert.equal(offline.unavailableCompletedCount, 1);

  const refreshed = projectGuestSoloCatalogueProgress(restored.snapshot(), CHALLENGES);
  assert.equal(refreshed.active?.id, "early-king-walk");
  assert.equal(refreshed.activeUnavailable, false);
  assert.equal(refreshed.unavailableCompletedCount, 0);
  assert.equal(refreshed.unlocked.length, 2);
  assert.equal(JSON.stringify(restored.snapshot()), original);

  await restored.start("knights-before-coffee", "lichess", "guest-player");
  const available = projectGuestSoloCatalogueProgress(restored.snapshot(), OFFLINE_MOBILE_BOOTSTRAP.challenges);
  assert.equal(available.active?.id, "knights-before-coffee");
  assert.equal(available.activeUnavailable, false);
  await restored.deactivate("knights-before-coffee");
  assert.equal(projectGuestSoloCatalogueProgress(restored.snapshot(), OFFLINE_MOBILE_BOOTSTRAP.challenges).activeUnavailable, false);
});

test("guest Home renders unavailable progress guidance instead of the empty or incomplete summary", () => {
  const summary = providerSource.slice(providerSource.indexOf("export function GuestSoloSummary("), providerSource.indexOf("export function GuestOfficialSoloCard("));
  assert.match(summary, /projectGuestSoloCatalogueProgress\(state, bootstrap\.challenges\)/);
  assert.match(summary, /activeUnavailable \? <Text[^>]*>Your active Solo Side Quest is saved[\s\S]*Starting another Solo Side Quest replaces this active run\.<\/Text> : <Text[^>]*>Choose an Official Solo Side Quest/);
  assert.match(summary, /unavailableCompletedCount > 0 \? <Text[^>]*>\{unavailableCompletedCount\} of your saved Coats of Arms cannot be displayed/);
  assert.match(summary, /Loading local Solo progress/);
});

test("the native Trophy Cabinet counts only displayed guest unlocks against the displayed catalogue", () => {
  const app = readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
  const cabinet = app.slice(app.indexOf("function CoatBoardDashboard("), app.indexOf("function SocialSignInButtonContent("));
  assert.match(cabinet, /projectGuestSoloCatalogueProgress\(guest\.state, bootstrap\.challenges\)/);
  assert.match(cabinet, /signedIn \? officialCompleted\.length : guestCatalogueProgress\.unlocked\.length/);
  assert.match(cabinet, /!signedIn && guestCatalogueProgress\.unavailableCompletedCount > 0 \? <Text[^>]*>\{guestCatalogueProgress\.unavailableCompletedCount\} of your saved Coats of Arms cannot be displayed/);
  assert.match(cabinet, /\$\{earnedIds\.size\} local Coats of Arms on this device/);
});
