import assert from "node:assert/strict";
import test from "node:test";
import { createGuestChunkStorage, createGuestSoloStore, type GuestReceipt } from "../apps/mobile/src/guest/guestSolo";

const key = "sqc.guest-solo.v1";
const run = { challengeId: "finish-any-game", provider: "lichess", username: "guest-player", startedAt: "2026-11-13T12:00:00Z" };

test("corrupt local ledgers fail closed without replacing data or exposing a fake active run", async () => {
  const invalid = [
    { version: 1, active: run, completed: [] },
    { version: 1, active: { ...run, challengeId: "private-quest" }, completed: {} },
    { version: 1, active: { ...run, username: "private@example.com" }, completed: {} },
    { version: 1, active: { ...run, provider: "attacker" }, completed: {} },
    { version: 1, active: { ...run, startedAt: "not-a-date" }, completed: {} },
    { version: 1, active: null, completed: { "finish-any-game": { status: "passed", gameId: "abcdefgh", summary: "Forged without provider time" } } },
    { version: 1, active: null, completed: {}, receipt: { status: "unexpected", summary: "Bad", gameId: "" } },
  ];
  for (const payload of invalid) {
    const raw = JSON.stringify(payload);
    const disk = new Map([[key, raw]]);
    const store = createGuestSoloStore({ getItem: async k => disk.get(k) ?? null, setItem: async (k, v) => { disk.set(k, v); } }, ["finish-any-game"]);
    await assert.rejects(store.load(), /read|progress|storage/i);
    assert.equal(store.snapshot().active, null);
    await assert.rejects(store.start("finish-any-game", "lichess", "guest-player"), /loading/);
    assert.equal(disk.get(key), raw);
  }
});

test("native UTF-8 chunk boundaries preserve supplementary Unicode characters", async () => {
  const disk = new Map<string, string>();
  const storage = createGuestChunkStorage({
    getItem: async k => disk.get(k) ?? null,
    setItem: async (k, v) => { assert.ok(Buffer.byteLength(v, "utf8") <= 1000); disk.set(k, Buffer.from(v, "utf8").toString("utf8")); },
  });
  const value = "a".repeat(249) + "🙂" + "♞".repeat(700) + "🦄".repeat(300);
  await storage.setItem(key, value);
  assert.equal(await storage.getItem(key), value);
});

test("malformed proof responses cannot become persisted local completion", async () => {
  const disk = new Map<string, string>();
  const store = createGuestSoloStore({ getItem: async k => disk.get(k) ?? null, setItem: async (k, v) => { disk.set(k, v); } }, ["finish-any-game"], () => new Date("2026-11-13T12:02:00Z"));
  await store.load();
  await store.start(run.challengeId, "lichess", run.username);
  const saved = disk.get(key);
  await assert.rejects(store.check(async () => ({ status: "unrecognized", gameId: "abcdefgh", summary: "Bad proof" }) as unknown as GuestReceipt), /proof|receipt/i);
  assert.equal(disk.get(key), saved);
});
