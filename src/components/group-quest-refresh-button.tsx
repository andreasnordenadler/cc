"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { buildMultiplayerCompletion, type MultiplayerCompletionQuestDetail } from "@/lib/multiplayer-completion-celebration";
import { SoloCompletionCelebration } from "./solo-completion-celebration";

export default function GroupQuestRefreshButton({
  id,
  finished = false,
  className,
  label = "Check my latest games",
  questDetails = [],
}: {
  id: string;
  finished?: boolean;
  className?: string;
  label?: string;
  questDetails?: MultiplayerCompletionQuestDetail[];
}) {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [completion, setCompletion] = useState<ReturnType<typeof buildMultiplayerCompletion>>(null);
  const refreshButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={refreshButtonRef}
        className={className ?? "button secondary groupquest-refresh-button"}
        type="button"
        aria-label="Refresh checks"
        disabled={refreshing || finished}
        onClick={async () => {
          if (finished) {
            setStatus("Final standings are frozen for this Multiplayer Side Quest.");
            return;
          }
          setRefreshing(true);
          setStatus(null);
          const unconfirmed = "Could not confirm the proof check. Reconnect if needed, then refresh this page to see any saved result before checking again.";
          try {
            const response = await fetch(`/api/groupquests/${id}/refresh`, { method: "POST" });
            const payload = await response.json().catch(() => null);
            if (!response.ok) {
              setStatus(payload?.error === "not_joined"
                ? "Join this Multiplayer Side Quest before refreshing checks."
                : payload?.error === "sign_in_required"
                  ? "Sign in to refresh Multiplayer Side Quest checks."
                  : payload?.error === "finished"
                    ? "Final standings are frozen for this Multiplayer Side Quest."
                    : "Could not refresh checks right now.");
              return;
            }

            if (payload?.ok !== true || !Array.isArray(payload.checks) || !Array.isArray(payload.newlyPassedQuestIds)
              || !payload.checks.every((check: unknown) => typeof check === "object" && check !== null
                && "questId" in check && typeof check.questId === "string" && check.questId.length > 0 && "status" in check
                && (check.status === "passed" || check.status === "failed" || check.status === "pending"))
              || !payload.newlyPassedQuestIds.every((questId: unknown) => typeof questId === "string")) {
              setStatus(unconfirmed);
              return;
            }

            const passed = payload.checks.filter((check: { status: string }) => check.status === "passed");
            const passedIds = new Set(passed.map((check: { questId: string }) => check.questId));
            if (!payload.newlyPassedQuestIds.every((questId: string) => passedIds.has(questId))) {
              setStatus(unconfirmed);
              return;
            }
            setStatus(`${passed.length} of ${payload.checks.length} Side Quests verified from your latest public games.`);
            setRefreshing(false);
            setCompletion(buildMultiplayerCompletion({
              newlyPassedQuestIds: payload.newlyPassedQuestIds,
              questDetails,
            }));
            router.refresh();
          } catch {
            setStatus(unconfirmed);
          } finally {
            setRefreshing(false);
          }
        }}
      >
        {finished ? "Final standings frozen" : refreshing ? "Checking…" : label}
      </button>
      {status ? <small role="status" aria-live="polite">{status}</small> : null}
      {completion ? (
        <SoloCompletionCelebration
          completion={completion.completion}
          mode="multiplayer"
          extraCompletedCount={completion.extraCompletedCount}
          onClose={() => setCompletion(null)}
          returnFocusRef={refreshButtonRef}
        />
      ) : null}
    </>
  );
}
