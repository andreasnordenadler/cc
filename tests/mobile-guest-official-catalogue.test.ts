import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHALLENGES } from "../src/lib/challenges";
import { createGuestSoloStore } from "../apps/mobile/src/guest/guestSolo";

const providerSource = readFileSync(new URL("../apps/mobile/src/guest/GuestSoloUI.tsx", import.meta.url), "utf8");

test("the real guest provider accepts every official Solo quest, not just offline sample cards", async () => {
  assert.doesNotMatch(providerSource, /OFFLINE_MOBILE_BOOTSTRAP\.challenges\.map/,
    "The five-card offline preview must not define the real guest-play allowlist.");
  assert.match(providerSource, /OFFICIAL_GUEST_SOLO_IDS/);
  const { OFFICIAL_GUEST_SOLO_IDS } = await import("../apps/mobile/src/guest/officialSoloIds");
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
