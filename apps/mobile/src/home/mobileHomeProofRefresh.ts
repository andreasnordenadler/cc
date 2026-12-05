import { freshMobileSoloProofReceipt, MOBILE_SOLO_CHECK_ACKNOWLEDGED_UNSYNCED, MOBILE_SOLO_COMPLETED_UNSYNCED, validateMobileSoloProofAcknowledgement, type MobileSoloProofAcknowledgement, type MobileSoloProofReceiptIdentity } from "../proof/mobileSoloProofFeedback";

export type MobileHomeProofRefreshSnapshot = {
  activeQuestId: string | null;
  activeQuestStartedAt: string | null;
  activeQuestCompleted: boolean;
  latestReceipt: MobileSoloProofReceiptIdentity | null;
  feedback: string;
};

export type MobileHomeProofRefreshFeedback = {
  kind: "success" | "error";
  message: string;
};

export type MobileHomeProofRefreshActionState = {
  busy: boolean;
  message: string | null;
  error: string | null;
};

export function toMobileHomeProofRefreshActionState(feedback: MobileHomeProofRefreshFeedback | null): MobileHomeProofRefreshActionState {
  if (!feedback) return { busy: false, message: null, error: null };
  return feedback.kind === "success"
    ? { busy: false, message: feedback.message, error: null }
    : { busy: false, message: null, error: feedback.message };
}

type RefreshDependencies = {
  challengeId: string;
  syncAccount: () => Promise<MobileHomeProofRefreshSnapshot>;
  checkProof: (challengeId: string) => Promise<unknown>;
};

type PendingAttempt = {
  challengeId: string;
  startedAt: string | null;
  previousReceipt: MobileSoloProofReceiptIdentity | null;
  receiptIdentity: string | null;
  acknowledgement: MobileSoloProofAcknowledgement | null;
};

function acknowledgementFallback(acknowledgement: MobileSoloProofAcknowledgement) {
  return acknowledgement === "completed" ? MOBILE_SOLO_COMPLETED_UNSYNCED : MOBILE_SOLO_CHECK_ACKNOWLEDGED_UNSYNCED;
}

function matchesAcknowledgedReceipt(attempt: PendingAttempt, account: MobileHomeProofRefreshSnapshot) {
  const receipt = freshMobileSoloProofReceipt(account.latestReceipt, attempt.previousReceipt, attempt.challengeId, "check");
  return Boolean(receipt && (attempt.acknowledgement === "completed" ? receipt.status === "passed" : receipt.status !== "passed"));
}

export function createMobileHomeProofRefreshCoordinator() {
  let homeVisit = 0;
  let inFlight: Promise<MobileHomeProofRefreshFeedback | null> | null = null;
  let pendingAttempt: PendingAttempt | null = null;

  const performRefresh = async ({ challengeId, syncAccount, checkProof }: RefreshDependencies): Promise<MobileHomeProofRefreshFeedback> => {
    let accountBeforeCheck: MobileHomeProofRefreshSnapshot;
    try {
      accountBeforeCheck = await syncAccount();
    } catch {
      if (pendingAttempt?.challengeId === challengeId && pendingAttempt.acknowledgement) {
        return { kind: "success", message: acknowledgementFallback(pendingAttempt.acknowledgement) };
      }
      return {
        kind: "error",
        message: "Couldn’t sync your proof. Check your connection, then pull down to try again.",
      };
    }
    const receiptIdentity = accountBeforeCheck.latestReceipt
      ? `${accountBeforeCheck.latestReceipt.id ?? ""}\u0000${accountBeforeCheck.latestReceipt.challengeId ?? ""}\u0000${accountBeforeCheck.latestReceipt.checkedAt ?? ""}`
      : null;
    const pendingAttemptToReconcile = pendingAttempt;
    const syncedPendingAttempt = Boolean(
      pendingAttemptToReconcile
      && accountBeforeCheck.latestReceipt?.challengeId === pendingAttemptToReconcile.challengeId
      && receiptIdentity !== pendingAttemptToReconcile.receiptIdentity,
    );

    if (pendingAttemptToReconcile) {
      const { acknowledgement } = pendingAttemptToReconcile;
      if (acknowledgement) {
        // A confirmed outcome never becomes a failed mutation just because the
        // account replica has not caught up. A different run may proceed after
        // this sync-only pull, without borrowing an old run's acknowledgement.
        if (accountBeforeCheck.activeQuestId !== pendingAttemptToReconcile.challengeId
          || accountBeforeCheck.activeQuestStartedAt !== pendingAttemptToReconcile.startedAt) {
          pendingAttempt = null;
          return { kind: "success", message: accountBeforeCheck.feedback };
        }
        if (matchesAcknowledgedReceipt(pendingAttemptToReconcile, accountBeforeCheck)) {
          if (acknowledgement !== "completed" || accountBeforeCheck.activeQuestCompleted) pendingAttempt = null;
          return { kind: "success", message: accountBeforeCheck.feedback };
        }
        if (accountBeforeCheck.activeQuestCompleted) pendingAttempt = null;
        if (acknowledgement === "checked" && !accountBeforeCheck.activeQuestCompleted) {
          // Keep the existing bounded sync-only step before a new deliberate
          // check for a generic acknowledged outcome, never for a known pass.
          pendingAttempt = null;
          return { kind: "success", message: "Proof check acknowledged. No new proof result arrived. Pull down once more to retry the check." };
        }
        return { kind: "success", message: acknowledgementFallback(acknowledgement) };
      }
      pendingAttempt = null;
      if (
        accountBeforeCheck.activeQuestId !== pendingAttemptToReconcile.challengeId
        || accountBeforeCheck.activeQuestCompleted
        || syncedPendingAttempt
      ) {
        return { kind: "success", message: accountBeforeCheck.feedback };
      }
      return {
        kind: "error",
        message: "No new proof result arrived. Pull down once more to retry the check.",
      };
    }

    if (accountBeforeCheck.activeQuestId !== challengeId) {
      pendingAttempt = null;
      return { kind: "success", message: accountBeforeCheck.feedback };
    }

    if (accountBeforeCheck.activeQuestCompleted) {
      pendingAttempt = null;
      return { kind: "success", message: accountBeforeCheck.feedback };
    }

    let acknowledgement: MobileSoloProofAcknowledgement;
    const attempt = { challengeId, startedAt: accountBeforeCheck.activeQuestStartedAt, previousReceipt: accountBeforeCheck.latestReceipt, receiptIdentity };
    try {
      acknowledgement = validateMobileSoloProofAcknowledgement(await checkProof(challengeId), challengeId, "check");
    } catch {
      pendingAttempt = { ...attempt, acknowledgement: null };
      return {
        kind: "error",
        message: "Proof refresh didn’t finish. It may have reached the referee. Pull down again to sync before retrying.",
      };
    }

    // The exact acknowledgement from the original action is known. Account sync may
    // refine its display, but must never reverse or guess the original outcome.
    const acknowledgedAttempt = { ...attempt, acknowledgement };
    pendingAttempt = acknowledgedAttempt;
    try {
      const account = await syncAccount();
      if (account.activeQuestId === challengeId && account.activeQuestStartedAt === attempt.startedAt && matchesAcknowledgedReceipt(acknowledgedAttempt, account)) {
        if (acknowledgement !== "completed" || account.activeQuestCompleted) pendingAttempt = null;
        return { kind: "success", message: account.feedback };
      }
      if (account.activeQuestId !== challengeId || account.activeQuestStartedAt !== attempt.startedAt || account.activeQuestCompleted) pendingAttempt = null;
    } catch { /* The acknowledged proof remains known while account sync fails. */ }
    return { kind: "success", message: acknowledgementFallback(acknowledgement) };
  };

  return {
    refresh(dependencies: RefreshDependencies): Promise<MobileHomeProofRefreshFeedback | null> {
      if (inFlight) return inFlight;
      const refreshVisit = homeVisit;
      inFlight = performRefresh(dependencies)
        .then((feedback) => refreshVisit === homeVisit ? feedback : null)
        .finally(() => {
          inFlight = null;
        });
      return inFlight;
    },
    leaveHome() {
      homeVisit += 1;
    },
  };
}
