import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";

test("guest starts a real local run and restores it after relaunch without account data", async () => {
  assert.ok(existsSync(new URL("../apps/mobile/src/guest/guestSolo.ts", import.meta.url)), "guest lifecycle is not implemented");
  const guest = await import("../apps/mobile/src/guest/guestSolo");
  const disk = new Map<string, string>();
  const storage = { getItem: async (key: string) => disk.get(key) ?? null, setItem: async (key: string, value: string) => { disk.set(key, value); } };
  const clock = () => new Date("2026-11-13T12:00:00Z");
  const store = guest.createGuestSoloStore(storage, ["finish-any-game"], clock);
  await store.load();
  await store.start("finish-any-game", "lichess", "guest-player");
  const restored = guest.createGuestSoloStore(storage, ["finish-any-game"], clock);
  await restored.load();
  assert.equal(restored.snapshot().active?.challengeId, "finish-any-game");
  assert.equal(restored.snapshot().active?.startedAt, clock().toISOString());
  assert.equal(restored.snapshot().active?.username, "guest-player");
  assert.deepEqual(Object.keys(restored.snapshot()).sort(), ["active", "completed", "receipt", "version"]);
  assert.deepEqual([...disk.keys()], ["sqc.guest-solo.v1"]);
});

test("chunked device storage commits large guest ledgers atomically without touching auth keys", async () => {
  const { createGuestChunkStorage } = await import("../apps/mobile/src/guest/guestSolo");
  assert.equal(typeof createGuestChunkStorage, "function", "bounded native storage adapter missing");
  const disk = new Map<string, string>();
  let fail = false;
  const storage = createGuestChunkStorage({ getItem: async k => disk.get(k) ?? null, setItem: async (k, v) => { if (fail && k.endsWith(".head")) throw new Error("write failed"); assert.ok(v.length <= 1000); disk.set(k, v); } });
  await storage.setItem("sqc.guest-solo.v1", "a".repeat(6000));
  assert.equal(await storage.getItem("sqc.guest-solo.v1"), "a".repeat(6000));
  fail = true;
  await assert.rejects(storage.setItem("sqc.guest-solo.v1", "b".repeat(6000)), /write failed/);
  assert.equal(await storage.getItem("sqc.guest-solo.v1"), "a".repeat(6000));
  assert.ok([...disk.keys()].every(k => k.startsWith("sqc.guest-solo.v1.")));
});

async function fixture() {
  const guest = await import("../apps/mobile/src/guest/guestSolo");
  const disk = new Map<string, string>();
  const store = guest.createGuestSoloStore({ getItem: async k => disk.get(k) ?? null, setItem: async (k, v) => { disk.set(k, v); } }, ["finish-any-game", "no-castle-club"], () => new Date("2026-11-13T12:00:00Z"));
  await store.load();
  await store.start("finish-any-game", "lichess", "guest-player");
  return store;
}

test("guest checks public proof, enforces strict fresh-game cutoff and persists local completion", async () => {
  const store = await fixture();
  assert.equal(typeof store.check, "function", "guest proof check is missing");
  const verdict = { status: "passed" as const, gameId: "abcdefgh", summary: "Finished public game.", startedGameAt: "2026-11-13T12:00:00Z" };
  await store.check(async run => { assert.equal(run.username, "guest-player"); return verdict; });
  assert.equal(store.snapshot().receipt?.status, "pending");
  assert.deepEqual(store.snapshot().completed, {});
  await store.check(async () => ({ ...verdict, startedGameAt: "2026-11-13T12:00:01Z" }));
  assert.equal(store.snapshot().completed["finish-any-game"].gameId, "abcdefgh");
  await store.deactivate("finish-any-game");
  assert.equal(store.snapshot().active, null);
  assert.ok(store.snapshot().completed["finish-any-game"]);
  await store.reset("finish-any-game");
  assert.deepEqual(store.snapshot().completed, {});
});

test("resetting an earlier completion keeps the active quest and its latest receipt after reload", async () => {
  const { createGuestSoloStore } = await import("../apps/mobile/src/guest/guestSolo");
  const disk = new Map<string, string>();
  const storage = { getItem: async (key: string) => disk.get(key) ?? null, setItem: async (key: string, value: string) => { disk.set(key, value); } };
  const challengeIds = ["finish-any-game", "no-castle-club"];
  const clock = () => new Date("2026-11-13T12:00:00Z");
  const store = createGuestSoloStore(storage, challengeIds, clock);
  await store.load();
  await store.start("finish-any-game", "lichess", "guest-player");
  await store.check(async () => ({ status: "passed", gameId: "gameAAAA", summary: "Completed earlier quest", startedGameAt: "2026-11-13T12:00:01Z" }));
  await store.start("no-castle-club", "lichess", "guest-player");
  const receipt = { status: "failed" as const, gameId: "gameBBBB", summary: "Castled in game" };
  await store.check(async () => receipt);
  const active = store.snapshot().active;
  assert.ok(store.snapshot().completed["finish-any-game"]);
  assert.deepEqual(store.snapshot().receipt, receipt);

  await store.reset("finish-any-game");
  const restored = createGuestSoloStore(storage, challengeIds, clock);
  await restored.load();
  assert.deepEqual(restored.snapshot(), { version: 1, active, completed: {}, receipt });

  await restored.check(async () => ({ status: "passed", gameId: "gameCCCC", summary: "Completed active quest", startedGameAt: "2026-11-13T12:00:02Z" }));
  assert.ok(restored.snapshot().completed["no-castle-club"]);
  await restored.reset("no-castle-club");
  assert.deepEqual(restored.snapshot(), { version: 1, active: null, completed: {}, receipt: null });
});

test("guest state refuses unknown quests, invalid handles, missing starts and storage failures", async () => {
  const store = await fixture();
  await assert.rejects(store.start("custom-private", "lichess", "guest-player"), /official/);
  await assert.rejects(store.start("finish-any-game", "lichess", "private@example.com"), /public chess username/);
  await store.deactivate("finish-any-game");
  await assert.rejects(store.check(async () => { throw new Error("must not fetch"); }), /Start/);
  const { createGuestSoloStore } = await import("../apps/mobile/src/guest/guestSolo");
  const broken = createGuestSoloStore({ getItem: async () => null, setItem: async () => { throw new Error("disk full"); } }, ["finish-any-game"]);
  await broken.load();
  await assert.rejects(broken.start("finish-any-game", "lichess", "guest-player"), /disk full/);
  assert.equal(broken.snapshot().active, null, "never claim a run was persisted after failed write");
});

test("a late check cannot award a replacement run and missing provider time fails closed", async () => {
  const store = await fixture();
  await store.check(async () => ({ status: "passed", gameId: "abcdefgh", summary: "Missing clock" }));
  assert.equal(store.snapshot().receipt?.status, "pending");
  let resolve!: (v: import("../apps/mobile/src/guest/guestSolo").GuestReceipt) => void;
  const check = store.check(() => new Promise(r => { resolve = r; }));
  await store.start("no-castle-club", "chesscom", "other-player");
  resolve({ status: "passed", gameId: "abcdefgh", summary: "Late proof", startedGameAt: "2026-11-13T12:01:00Z" });
  await assert.rejects(check, /changed/);
  assert.deepEqual(store.snapshot().completed, {});
});
