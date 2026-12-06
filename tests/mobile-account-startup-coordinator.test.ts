import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createMobileAccountStartupCoordinator } from "../apps/mobile/src/account/mobileAccountStartup";
import { createMobileSessionGuard, loadMobileAccount } from "../apps/mobile/src/account/loadMobileAccount";

type Account = { authenticated: boolean; revision: string };
const fallback: Account = { authenticated: false, revision: "fallback" };
const authenticated = (revision: string): Account => ({ authenticated: true, revision });

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

async function drainMicrotasks() {
  for (let index = 0; index < 8; index += 1) await Promise.resolve();
}

function fakeClock() {
  let now = 0;
  let nextId = 0;
  const timers = new Map<number, { at: number; callback: () => void }>();
  return {
    now: () => now,
    pending: () => timers.size,
    schedule(callback: () => void, delayMs: number) {
      const id = nextId++;
      timers.set(id, { at: now + delayMs, callback });
      return () => { timers.delete(id); };
    },
    async advanceTo(limit: number) {
      assert.ok(limit >= now);
      for (;;) {
        const next = [...timers.entries()].sort((left, right) => left[1].at - right[1].at)[0];
        if (!next || next[1].at > limit) break;
        const [id, timer] = next;
        timers.delete(id);
        now = timer.at;
        timer.callback();
        await drainMicrotasks();
      }
      now = limit;
      await drainMicrotasks();
    },
  };
}

function harness({ fetchAccount, isLoaded = true, isSignedIn = true, isSessionCurrent = () => true, getSessionToken = async () => "fixture-session" as string | null }: {
  fetchAccount: () => Promise<Account>;
  isLoaded?: boolean;
  isSignedIn?: boolean;
  isSessionCurrent?: () => boolean;
  getSessionToken?: () => Promise<string | null>;
}) {
  const clock = fakeClock();
  const startup = createMobileAccountStartupCoordinator<Account>();
  const applied: Account[] = [];
  const starts: number[] = [];
  let inFlight = 0;
  let peak = 0;
  let fallbacks = 0;
  const loadScopedAccount = (isCurrent = isSessionCurrent) => loadMobileAccount({
    isLoaded, isSignedIn, isCurrent, getSessionToken,
    fetchAccount: async () => {
      starts.push(clock.now());
      inFlight += 1;
      peak = Math.max(peak, inFlight);
      try { return await fetchAccount(); }
      finally { inFlight -= 1; }
    },
    applyAccount: (account) => {
      if (account.authenticated) startup.stop();
      applied.push(account);
    },
    applyFallback: () => { fallbacks += 1; },
    applySignedInFallback: () => { fallbacks += 1; },
    fallbackAccount: fallback,
  });
  return {
    clock, starts, applied, peak: () => peak, fallbacks: () => fallbacks,
    start: () => startup.start({ loadAccount: loadScopedAccount, isAuthenticated: (account) => account.authenticated, shouldRetry: isLoaded && isSignedIn, isSessionCurrent, schedule: clock.schedule }),
    loadAccount: () => loadScopedAccount(),
  };
}

test("a slow healthy startup uses one read, not five overlapping reads at 0/400/1100/2500/4500 ms", async () => {
  const pending = deferred<Account>();
  const h = harness({ fetchAccount: () => pending.promise });
  h.start();
  await h.clock.advanceTo(5000);
  assert.deepEqual(h.starts, [0]);
  assert.equal(h.peak(), 1);
  assert.equal(h.clock.pending(), 0);
  assert.deepEqual(h.applied, []);
  pending.resolve(authenticated("startup"));
  await drainMicrotasks();
  await h.clock.advanceTo(20000);
  assert.deepEqual(h.starts, [0]);
  assert.deepEqual(h.applied, [authenticated("startup")]);
});

test("only settled failed or unauthenticated startup reads schedule the next recovery delay", async () => {
  const first = deferred<Account>();
  const h = harness({ fetchAccount: () => {
    if (h.starts.length === 1) return first.promise;
    return Promise.resolve(h.starts.length === 2 ? fallback : authenticated("recovered"));
  } });
  h.start();
  await h.clock.advanceTo(3000);
  assert.deepEqual(h.starts, [0]);
  first.reject(new Error("fixture timeout"));
  await drainMicrotasks();
  await h.clock.advanceTo(3399);
  assert.deepEqual(h.starts, [0]);
  await h.clock.advanceTo(3400);
  assert.deepEqual(h.starts, [0, 3400]);
  await h.clock.advanceTo(4500);
  assert.deepEqual(h.starts, [0, 3400, 4500]);
  assert.equal(h.peak(), 1);
  assert.deepEqual(h.applied, [fallback, authenticated("recovered")]);
  await h.clock.advanceTo(20000);
  assert.equal(h.starts.length, 3);
});

test("persistent failure is bounded to one initial request and four sequential retries", async () => {
  const h = harness({ fetchAccount: async () => { throw new Error("offline fixture"); } });
  h.start();
  await h.clock.advanceTo(60000);
  assert.deepEqual(h.starts, [0, 400, 1500, 4000, 8500]);
  assert.equal(h.peak(), 1);
  assert.equal(h.fallbacks(), 5);
  assert.equal(h.clock.pending(), 0);
});

test("a successful independent account refresh stops pending startup work without sharing or applying the old result", async () => {
  const initial = deferred<Account>();
  const h = harness({ fetchAccount: () => h.starts.length === 1 ? initial.promise : Promise.resolve(authenticated(`refresh-${h.starts.length}`)) });
  h.start();
  await h.clock.advanceTo(1000);
  assert.deepEqual(h.starts, [0]);
  const postMutationRefresh = await h.loadAccount();
  assert.deepEqual(postMutationRefresh, authenticated("refresh-2"));
  assert.deepEqual(h.starts, [0, 1000]);
  initial.resolve(authenticated("stale-startup"));
  await drainMicrotasks();
  await h.clock.advanceTo(20000);
  assert.deepEqual(h.applied, [authenticated("refresh-2")]);
  assert.deepEqual(await h.loadAccount(), authenticated("refresh-3"));
  assert.deepEqual(h.starts, [0, 1000, 20000]);
});

test("an unsuccessful independent refresh does not consume any pending startup retry", async () => {
  const h = harness({ fetchAccount: async () => {
    if (h.starts.length < 3) throw new Error("offline fixture");
    return authenticated("recovered");
  } });
  h.start();
  await h.clock.advanceTo(100);
  assert.deepEqual(await h.loadAccount(), fallback);
  await h.clock.advanceTo(400);
  assert.deepEqual(h.starts, [0, 100, 400]);
  assert.deepEqual(h.applied, [authenticated("recovered")]);
});

test("cleanup or revoked session prevents late apply and further startup retries", async () => {
  for (const reason of ["cleanup", "logout"] as const) {
    const pending = deferred<Account>();
    const guard = createMobileSessionGuard({ getSessionToken: async () => "fixture-token", signOut: async () => {}, onInvalidate: () => {} });
    const h = harness({ fetchAccount: () => pending.promise, getSessionToken: guard.getSessionToken, isSessionCurrent: guard.isCurrent });
    const stop = h.start();
    await h.clock.advanceTo(100);
    if (reason === "cleanup") stop();
    else await guard.signOut();
    pending.resolve(authenticated("late"));
    await drainMicrotasks();
    await h.clock.advanceTo(20000);
    assert.deepEqual(h.starts, [0]);
    assert.deepEqual(h.applied, []);
    assert.equal(h.clock.pending(), 0);
  }
});

test("startup cancellation while its token is pending prevents a later account request", async () => {
  const token = deferred<string>();
  const h = harness({ getSessionToken: () => token.promise, fetchAccount: async () => { throw new Error("must not fetch after cleanup"); } });
  const stop = h.start();
  await h.clock.advanceTo(100);
  stop();
  token.resolve("fixture-token");
  await drainMicrotasks();
  await h.clock.advanceTo(20000);
  assert.deepEqual(h.starts, []);
  assert.deepEqual(h.applied, []);
  assert.equal(h.clock.pending(), 0);
});

test("cleanup cancels a queued retry after a genuine failure", async () => {
  const h = harness({ fetchAccount: async () => { throw new Error("offline fixture"); } });
  const stop = h.start();
  await h.clock.advanceTo(100);
  assert.equal(h.clock.pending(), 1);
  stop();
  await h.clock.advanceTo(20000);
  assert.deepEqual(h.starts, [0]);
  assert.equal(h.clock.pending(), 0);
});

test("signed-out and not-yet-loaded startup retain one ordinary initial load without retries", async () => {
  const signedOut = harness({ isSignedIn: false, fetchAccount: async () => fallback });
  signedOut.start();
  await signedOut.clock.advanceTo(20000);
  assert.deepEqual(signedOut.starts, [0]);
  assert.deepEqual(signedOut.applied, [fallback]);
  const notLoaded = harness({ isLoaded: false, fetchAccount: async () => { throw new Error("must not fetch"); } });
  notLoaded.start();
  await notLoaded.clock.advanceTo(20000);
  assert.deepEqual(notLoaded.starts, []);
  assert.equal(notLoaded.fallbacks(), 1);
});

test("the actual native shell wires startup through the coordinator without routing ordinary refreshes through it", () => {
  const source = readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
  const shell = source.slice(source.indexOf("function MobileShell("), source.indexOf("function GlobalHamburgerMenu("));
  assert.match(shell, /useState\(createMobileAccountStartupCoordinator<MobileAccountResponse>\)/);
  assert.match(shell, /useEffect\(\(\) => startupAccountLoad\.start\(\{\s*loadAccount: loadScopedAccount,\s*isAuthenticated: isAuthenticatedAccount,\s*shouldRetry: authBridge\.isLoaded && authBridge\.isSignedIn,\s*isSessionCurrent: authBridge\.isSessionCurrent,/);
  assert.match(shell, /if \(isAuthenticatedAccount\(account\)\) startupAccountLoad\.stop\(\);\s*setShell/);
  assert.match(shell, /const loadScopedAccount = useCallback\(\(isCurrent = authBridge\.isSessionCurrent\) => loadMobileAccount\(/);
  assert.match(shell, /const loadAccount = useCallback\(\(\) => loadScopedAccount\(\), \[loadScopedAccount\]\)/);
  assert.match(shell, /onAccountUpdated=\{loadAccount\}/);
  assert.match(shell, /Promise\.all\(\[loadBootstrap\(\{ refresh: true \}\), loadAccount\(\)\]\)/);
  assert.doesNotMatch(shell, /accountTimer|retryTimers/);
});
