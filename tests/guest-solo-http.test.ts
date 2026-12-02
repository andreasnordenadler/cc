import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";

test("guest proof HTTP boundary is bounded, no-store, read-only and leaves account API authenticated", async () => {
  assert.ok(existsSync(new URL("../src/lib/guest-solo-http.ts", import.meta.url)), "guest proof HTTP boundary missing");
  const { createGuestSoloHandler } = await import("../src/lib/guest-solo-http");
  let calls = 0;
  const handler = createGuestSoloHandler(async payload => { calls++; assert.equal((payload as { username?: unknown }).username, "public-player"); return { status: "pending", gameId: "", summary: "No new public game" }; });
  const request = (body: string) => new Request("http://localhost/api/mobile/guest-solo", { method: "POST", body, headers: { "Content-Type": "application/json" } });
  assert.equal((await handler(request("{"))).status, 400);
  assert.equal((await handler(request("x".repeat(2049)))).status, 413);
  assert.equal(calls, 0);
  const response = await handler(request(JSON.stringify({ username: "public-player" })));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal((await response.json()).scope, "device-only");
  const accountRoute = readFileSync(new URL("../src/app/api/mobile/quest/route.ts", import.meta.url), "utf8");
  assert.match(accountRoute, /if \(!userId\)[\s\S]*?status: 401/);
  const proxy = readFileSync(new URL("../src/proxy.ts", import.meta.url), "utf8");
  assert.match(proxy, /pathname === "\/api\/mobile\/guest-solo"/);
  assert.match(proxy, /return clerkProxy\(request, event\)/);
});

test("guest HTTP admission bounds parallel public lookups", async () => {
  const { createGuestSoloHandler } = await import("../src/lib/guest-solo-http");
  type PendingProof = { status: "pending"; gameId: string; summary: string };
  let finish!: (v: PendingProof) => void;
  const waiting = new Promise<PendingProof>(r => { finish = r; });
  const handler = createGuestSoloHandler(async () => waiting);
  const make = () => new Request("http://localhost/api/mobile/guest-solo", { method: "POST", body: "{}", headers: { "Content-Type": "application/json" } });
  const active = Array.from({ length: 4 }, () => handler(make()));
  await new Promise(r => setImmediate(r));
  assert.equal((await handler(make())).status, 429);
  finish({ status: "pending", gameId: "", summary: "No game" });
  assert.equal((await Promise.all(active)).length, 4);
});
