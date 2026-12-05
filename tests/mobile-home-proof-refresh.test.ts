import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  createMobileHomeProofRefreshCoordinator,
  toMobileHomeProofRefreshActionState,
  type MobileHomeProofRefreshSnapshot,
} from "../apps/mobile/src/home/mobileHomeProofRefresh";

function activeSnapshot(overrides: Partial<MobileHomeProofRefreshSnapshot> = {}): MobileHomeProofRefreshSnapshot {
  return {
    activeQuestId: "finish-any-game",
    activeQuestStartedAt: "2026-09-09T01:00:00.000Z",
    activeQuestCompleted: false,
    latestReceipt: null,
    feedback: "No qualifying game found yet.",
    ...overrides,
  };
}

const questId = "finish-any-game";
function acknowledgement(completed = false, challengeId = questId) {
  return { apiVersion: 1, authenticated: true, ok: true, action: "check", challengeId, message: completed ? "Quest completed." : "Latest-game check done." };
}
function receipt(status: string, checkedAt = "2026-09-09T02:00:01.000Z", challengeId = questId) {
  return { id: `${challengeId}:lichess:${checkedAt}:0`, challengeId, provider: "lichess", status, checkedAt };
}

test("a suppressed Home proof result releases the refresh button", () => {
  assert.deepEqual(toMobileHomeProofRefreshActionState(null), {
    busy: false,
    message: null,
    error: null,
  });
});

test("a successful Home proof result becomes inline success feedback", () => {
  assert.deepEqual(toMobileHomeProofRefreshActionState({ kind: "success", message: "Proof accepted." }), {
    busy: false,
    message: "Proof accepted.",
    error: null,
  });
});

test("a failed Home proof result becomes inline retry guidance", () => {
  assert.deepEqual(toMobileHomeProofRefreshActionState({ kind: "error", message: "Pull down again to sync." }), {
    busy: false,
    message: null,
    error: "Pull down again to sync.",
  });
});

test("a rejected pull-to-refresh proof check resolves with safe retry guidance", async () => {
  const coordinator = createMobileHomeProofRefreshCoordinator();

  const result = await coordinator.refresh({
    challengeId: "finish-any-game",
    syncAccount: async () => activeSnapshot(),
    checkProof: async () => {
      throw new Error("https://provider.example/private upstream socket failed");
    },
  });

  assert.deepEqual(result, {
    kind: "error",
    message: "Proof refresh didn’t finish. It may have reached the referee. Pull down again to sync before retrying.",
  });
  assert.doesNotMatch(result.message, /provider|private|socket/i);
});

test("an acknowledged Home completion remains completed through failed, stale, contradictory or foreign post-check sync", async () => {
  const old = receipt("failed", "2026-09-09T01:30:00.000Z");
  const before = activeSnapshot({ latestReceipt: old, feedback: "That game did not match." });
  for (const later of [
    () => { throw new Error("offline replica fixture"); },
    () => before,
    () => activeSnapshot(),
    () => activeSnapshot({ latestReceipt: receipt("failed"), feedback: "That game did not match." }),
    () => activeSnapshot({ latestReceipt: receipt("passed", undefined, "foreign-quest"), feedback: "Another quest completed." }),
    () => activeSnapshot({ latestReceipt: { ...receipt("passed"), id: "finish-any-game:lichess:submitted:2026-09-09T02:00:01.000Z" }, feedback: "Unrelated submitted game." }),
  ]) {
    const coordinator = createMobileHomeProofRefreshCoordinator();
    let reads = 0;
    let checks = 0;
    const deps = {
      challengeId: questId,
      syncAccount: async () => ++reads === 1 ? before : later(),
      checkProof: async () => { checks += 1; return acknowledgement(true); },
    };
    for (let pull = 0; pull < 3; pull++) {
      assert.deepEqual(await coordinator.refresh(deps), { kind: "success", message: "Quest completed. Your proof is saved; refresh your account to view it." });
    }
    assert.equal(checks, 1, "known completion must not send a second check while its same run is unsynced");
  }
});

test("an acknowledged Home outcome uses only a fresh receipt for its exact latest-game action and quest", async () => {
  for (const [completed, status, feedback] of [
    [true, "passed", "Quest completed. Your proof is ready."],
    [false, "failed", "Your game did not match this Side Quest."],
    [false, "pending", "Play a fresh public game."],
  ] as const) {
    const coordinator = createMobileHomeProofRefreshCoordinator();
    let reads = 0;
    const result = await coordinator.refresh({ challengeId: questId, checkProof: async () => acknowledgement(completed),
      syncAccount: async () => ++reads === 1 ? activeSnapshot() : activeSnapshot({ activeQuestCompleted: completed, latestReceipt: receipt(status), feedback }) });
    assert.deepEqual(result, { kind: "success", message: feedback });
  }
});

test("a matching passed receipt with lagging incomplete active state does not admit a second Home proof check", async () => {
  const coordinator = createMobileHomeProofRefreshCoordinator();
  let current = activeSnapshot();
  let checks = 0;
  const deps = { challengeId: questId, syncAccount: async () => current, checkProof: async () => {
    checks++;
    current = activeSnapshot({ latestReceipt: receipt("passed"), feedback: "Quest completed. Your proof is ready." });
    return acknowledgement(true);
  } };
  assert.match((await coordinator.refresh(deps))?.message ?? "", /Quest completed/);
  assert.match((await coordinator.refresh(deps))?.message ?? "", /Quest completed/);
  assert.equal(checks, 1);
});

test("a generic acknowledged Home check stays honest through a stale or contradictory replica and preserves the sync-only step", async () => {
  for (const after of [activeSnapshot(), activeSnapshot({ latestReceipt: receipt("passed"), feedback: "Quest completed. Your proof is ready." })]) {
    const coordinator = createMobileHomeProofRefreshCoordinator();
    let reads = 0;
    let checks = 0;
    const deps = {
      challengeId: questId,
      syncAccount: async () => ++reads === 1 ? activeSnapshot() : after,
      checkProof: async () => { checks++; return acknowledgement(); },
    };
    assert.deepEqual(await coordinator.refresh(deps), { kind: "success", message: "Proof check acknowledged. The latest result has not synced to your account yet. Refresh your account before checking again." });
    assert.deepEqual(await coordinator.refresh(deps), { kind: "success", message: "Proof check acknowledged. No new proof result arrived. Pull down once more to retry the check." });
    assert.equal(checks, 1);
    await coordinator.refresh(deps);
    assert.equal(checks, 2, "only a later explicit retry may check again for a generic acknowledgement");
  }
});

test("malformed or mismatched Home ACK is uncertain, not a successful check or implicit second request", async () => {
  for (const response of [null, { ...acknowledgement(true), ok: false }, { ...acknowledgement(true), authenticated: false }, { ...acknowledgement(true), action: "submit" }, acknowledgement(true, "other-quest"), { ...acknowledgement(true), message: "unexpected" }]) {
    const coordinator = createMobileHomeProofRefreshCoordinator();
    let reads = 0;
    let checks = 0;
    const deps = { challengeId: questId, syncAccount: async () => { reads++; return activeSnapshot(); }, checkProof: async () => { checks++; return response; } };
    const result = await coordinator.refresh(deps);
    assert.equal(result?.kind, "error");
    assert.match(result?.message ?? "", /may have reached the referee/);
    assert.equal(reads, 1);
    assert.equal((await coordinator.refresh(deps))?.kind, "error");
    assert.equal(checks, 1);
  }
});

test("a known completed acknowledgement cannot block a deliberately restarted same-id run", async () => {
  const coordinator = createMobileHomeProofRefreshCoordinator();
  let current = activeSnapshot();
  let checks = 0;
  const deps = { challengeId: questId, syncAccount: async () => current, checkProof: async () => { checks++; return acknowledgement(true); } };
  assert.match((await coordinator.refresh(deps))?.message ?? "", /Your proof is saved/);
  current = activeSnapshot({ activeQuestStartedAt: "2026-09-09T03:00:00.000Z", feedback: "New run synced." });
  assert.deepEqual(await coordinator.refresh(deps), { kind: "success", message: "New run synced." });
  assert.equal(checks, 1);
  await coordinator.refresh(deps);
  assert.equal(checks, 2);
});

test("overlapping pull-to-refresh gestures share one proof mutation", async () => {
  const coordinator = createMobileHomeProofRefreshCoordinator();
  let checkCalls = 0;
  let syncCalls = 0;
  let releaseCheck: (() => void) | undefined;
  const checkGate = new Promise<void>((resolve) => {
    releaseCheck = resolve;
  });
  const dependencies = {
    challengeId: "finish-any-game",
    syncAccount: async () => activeSnapshot({ feedback: "Proof result synced.", latestReceipt: ++syncCalls === 1 ? null : receipt("pending") }),
    checkProof: async () => {
      checkCalls += 1;
      await checkGate;
      return acknowledgement();
    },
  };

  const first = coordinator.refresh(dependencies);
  const second = coordinator.refresh(dependencies);
  await new Promise<void>((resolve) => setImmediate(resolve));

  assert.equal(checkCalls, 1);
  releaseCheck?.();
  assert.deepEqual(await first, { kind: "success", message: "Proof result synced." });
  assert.deepEqual(await second, { kind: "success", message: "Proof result synced." });
});

test("retry syncs a timed-out server success without sending a second proof check", async () => {
  const coordinator = createMobileHomeProofRefreshCoordinator();
  let syncCalls = 0;
  let checkCalls = 0;
  const syncAccount = async () => {
    syncCalls += 1;
    if (syncCalls === 1) return activeSnapshot();
    return activeSnapshot({
      activeQuestCompleted: true,
      latestReceipt: receipt("passed"),
      feedback: "Quest completed. Your proof is ready.",
    });
  };
  const checkProof = async () => {
    checkCalls += 1;
    throw new Error("Request timed out after the server accepted it.");
  };

  assert.equal((await coordinator.refresh({ challengeId: "finish-any-game", syncAccount, checkProof }))?.kind, "error");
  assert.deepEqual(await coordinator.refresh({ challengeId: "finish-any-game", syncAccount, checkProof }), {
    kind: "success",
    message: "Quest completed. Your proof is ready.",
  });
  assert.equal(checkCalls, 1);
});

test("retry recognizes a new receipt despite server and device clock skew", async () => {
  const coordinator = createMobileHomeProofRefreshCoordinator();
  let syncCalls = 0;
  let checkCalls = 0;
  const syncAccount = async () => {
    syncCalls += 1;
    return syncCalls === 1
      ? activeSnapshot()
      : activeSnapshot({
        latestReceipt: receipt("failed", "2026-09-09T01:59:59.000Z"),
        feedback: "That game did not match. Try another fresh public game.",
      });
  };
  const checkProof = async () => {
    checkCalls += 1;
    throw new Error("Request timed out after the server accepted it.");
  };

  assert.equal((await coordinator.refresh({ challengeId: "finish-any-game", syncAccount, checkProof }))?.kind, "error");
  assert.deepEqual(await coordinator.refresh({ challengeId: "finish-any-game", syncAccount, checkProof }), {
    kind: "success",
    message: "That game did not match. Try another fresh public game.",
  });
  assert.equal(checkCalls, 1);
});

test("an ambiguous failure gets one sync-only pull before a later explicit retry", async () => {
  const coordinator = createMobileHomeProofRefreshCoordinator();
  let checkCalls = 0;
  let syncCalls = 0;
  const dependencies = {
    challengeId: "finish-any-game",
    syncAccount: async () => activeSnapshot({ feedback: "No new proof result yet.", latestReceipt: ++syncCalls >= 4 ? receipt("pending") : null }),
    checkProof: async () => {
      checkCalls += 1;
      if (checkCalls === 1) throw new Error("The response was lost.");
      return acknowledgement();
    },
  };

  assert.equal((await coordinator.refresh(dependencies))?.kind, "error");
  assert.deepEqual(await coordinator.refresh(dependencies), {
    kind: "error",
    message: "No new proof result arrived. Pull down once more to retry the check.",
  });
  assert.equal(checkCalls, 1);
  assert.deepEqual(await coordinator.refresh(dependencies), {
    kind: "success",
    message: "No new proof result yet.",
  });
  assert.equal(checkCalls, 2);
});

test("a changed active quest gets a sync-only recovery pull after an ambiguous failure", async () => {
  const coordinator = createMobileHomeProofRefreshCoordinator();
  let checkCalls = 0;

  assert.equal((await coordinator.refresh({
    challengeId: "finish-any-game",
    syncAccount: async () => activeSnapshot(),
    checkProof: async () => {
      checkCalls += 1;
      throw new Error("The response was lost.");
    },
  }))?.kind, "error");

  assert.deepEqual(await coordinator.refresh({
    challengeId: "win-as-white",
    syncAccount: async () => activeSnapshot({
      activeQuestId: "win-as-white",
      feedback: "Your next Side Quest is synced.",
    }),
    checkProof: async () => {
      checkCalls += 1;
    },
  }), {
    kind: "success",
    message: "Your next Side Quest is synced.",
  });
  assert.equal(checkCalls, 1);
});

test("an account sync failure resolves with connection guidance and sends no proof check", async () => {
  const coordinator = createMobileHomeProofRefreshCoordinator();
  let checkCalls = 0;

  const result = await coordinator.refresh({
    challengeId: "finish-any-game",
    syncAccount: async () => {
      throw new Error("private provider response");
    },
    checkProof: async () => {
      checkCalls += 1;
    },
  });

  assert.deepEqual(result, {
    kind: "error",
    message: "Couldn’t sync your proof. Check your connection, then pull down to try again.",
  });
  assert.equal(checkCalls, 0);
});

test("a synced account without the stale active quest sends no proof check", async () => {
  const coordinator = createMobileHomeProofRefreshCoordinator();
  let checkCalls = 0;

  const result = await coordinator.refresh({
    challengeId: "finish-any-game",
    syncAccount: async () => activeSnapshot({
      activeQuestId: null,
      feedback: "Your latest account state is synced.",
    }),
    checkProof: async () => {
      checkCalls += 1;
    },
  });

  assert.deepEqual(result, { kind: "success", message: "Your latest account state is synced." });
  assert.equal(checkCalls, 0);
});

test("leaving Home suppresses feedback from an in-flight refresh", async () => {
  const coordinator = createMobileHomeProofRefreshCoordinator();
  let checkStarted: (() => void) | undefined;
  let releaseCheck: (() => void) | undefined;
  const started = new Promise<void>((resolve) => {
    checkStarted = resolve;
  });
  const checkGate = new Promise<void>((resolve) => {
    releaseCheck = resolve;
  });

  const refresh = coordinator.refresh({
    challengeId: "finish-any-game",
    syncAccount: async () => activeSnapshot({ feedback: "Proof result synced." }),
    checkProof: async () => {
      checkStarted?.();
      await checkGate;
      return acknowledgement();
    },
  });
  await started;
  coordinator.leaveHome();
  releaseCheck?.();

  assert.equal(await refresh, null);
});

test("the native shell invalidates and clears refresh feedback whenever Home is left", async () => {
  const source = await readFile(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");

  assert.match(source, /if \(shell\.activeTab === "home"\) return;\s*homeProofRefreshCoordinator\.leaveHome\(\);/);
  assert.match(source, /current\.activeTab === "home" \? \{ \.\.\.current, refreshFeedback \} : current/);
  assert.match(source, /current\.refreshFeedback === null \? current : \{ \.\.\.current, refreshFeedback: null \}/);
});

test("the active native shell routes home pull-to-refresh through the coordinator and announces feedback", async () => {
  const source = await readFile(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");

  assert.match(source, /createMobileHomeProofRefreshCoordinator/);
  assert.match(source, /homeProofRefreshCoordinator\.refresh\(\{/);
  assert.match(source, /return runMobileQuestAction\(\{ sessionToken, action: "check", challengeId: currentChallengeId \}\)/);
  assert.match(source, /syncAccountForProofRefresh/);
  assert.match(source, /activeQuestStartedAt: account\.activeQuest\?\.startedAt \?\? null/);
  assert.match(source, /provider: account\.latestReceipt\.provider,\s*status: account\.latestReceipt\.status/);
  assert.match(source, /refreshFeedback: MobileHomeProofRefreshFeedback \| null/);
  assert.match(source, /accessibilityRole="alert"/);
  assert.match(source, /accessibilityLiveRegion="polite"/);
  assert.match(source, /Pull down again to sync before retrying/);
});

test("Home refresh feedback stays below identity controls instead of preceding the negative-offset header", async () => {
  const source = await readFile(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
  const shellStart = source.indexOf("function ClerkMobileShell");
  const dashboardStart = source.indexOf("function TodayDashboard");
  const dashboardEnd = source.indexOf("function JoinedMultiplayerQuestModal", dashboardStart);
  const shellSource = source.slice(shellStart, dashboardStart);
  const dashboardSource = source.slice(dashboardStart, dashboardEnd);

  assert.doesNotMatch(shellSource, /testID="home-proof-refresh-feedback"/, "A preceding banner collides with Home's negative-offset identity header");
  assert.match(shellSource, /homeProofRefreshFeedback=\{shell\.refreshFeedback\}/);
  const identityControl = dashboardSource.indexOf('accessibilityLabel="Open account settings"');
  const feedback = dashboardSource.indexOf('testID="home-proof-refresh-feedback"');
  const questContent = dashboardSource.indexOf('{!hasChessAccount ?');
  assert.ok(identityControl !== -1 && feedback > identityControl && feedback < questContent, "Feedback must follow the identity row and precede quest content");
  assert.match(dashboardSource, /homeProofRefreshFeedback\.kind === "error"/);
  assert.match(dashboardSource, /accessibilityRole="alert"/);
  assert.match(dashboardSource, /accessibilityLiveRegion="polite"/);
});

test("the Home refresh button shares the retry-safe proof coordinator", async () => {
  const source = await readFile(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
  const dashboardStart = source.indexOf("function TodayDashboard");
  const dashboardEnd = source.indexOf("function JoinedMultiplayerQuestModal", dashboardStart);
  assert.notEqual(dashboardStart, -1);
  assert.notEqual(dashboardEnd, -1);
  const dashboardSource = source.slice(dashboardStart, dashboardEnd);

  assert.match(source, /onRefreshActiveProof=\{refreshActiveHomeProof\}/);
  assert.match(dashboardSource, /await onRefreshActiveProof\(signedIn\.activeQuest\.id\)/);
  assert.match(dashboardSource, /const feedback = toMobileHomeProofRefreshActionState\(result\);\s*setActionState\(feedback\);\s*return feedback;/);
  assert.doesNotMatch(dashboardSource, /if \(!result\) return/);
  assert.doesNotMatch(dashboardSource, /runMobileQuestAction/);
});
