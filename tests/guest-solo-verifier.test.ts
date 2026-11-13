import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";

const valid = { challengeId: "finish-any-game", provider: "lichess", username: "public-player", startedAt: "2026-11-13T12:00:00Z" };

test("stateless guest verifier validates before any provider access and never accepts client completion claims", async () => {
  assert.ok(existsSync(new URL("../src/lib/guest-solo-verifier.ts", import.meta.url)), "stateless guest proof service missing");
  const { verifyGuestSolo } = await import("../src/lib/guest-solo-verifier");
  let calls = 0;
  const verify = async () => { calls++; return { status: "passed" as const, gameId: "abcdefgh", summary: "Public proof", startedGameAt: "2026-11-13T12:01:00Z" }; };
  const now = new Date("2026-11-13T12:02:00Z");
  for (const patch of [{ challengeId: "custom-private" }, { provider: "fixture" }, { username: "x@example.com" }, { startedAt: "bad" }, { startedAt: "2026-11-14T12:00:00Z" }, { gameId: "https://evil.test/a" }, { userId: "fake", status: "passed" }]) {
    await assert.rejects(verifyGuestSolo({ ...valid, ...patch }, verify, now));
  }
  assert.equal(calls, 0);
  const result = await verifyGuestSolo(valid, verify, now);
  assert.equal(result.status, "passed");
  assert.deepEqual(Object.keys(result).sort(), ["gameId", "startedGameAt", "status", "summary"]);
  assert.equal(calls, 1);
});

test("guest verifier applies authoritative provider start cutoff to latest and submitted games", async () => {
  const { verifyGuestSolo } = await import("../src/lib/guest-solo-verifier");
  for (const gameId of [undefined, "abcdefgh"]) {
    for (const startedGameAt of [undefined, valid.startedAt, "2026-11-12T12:00:00Z"]) {
      const result = await verifyGuestSolo({ ...valid, ...(gameId ? { gameId } : {}) }, async input => {
        assert.equal(input.gameId, gameId);
        return { status: "passed", gameId: "abcdefgh", summary: "Old game", startedGameAt };
      }, new Date("2026-11-13T12:02:00Z"));
      assert.equal(result.status, "pending");
    }
  }
});
