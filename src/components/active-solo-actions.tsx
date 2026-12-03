"use client";

import { useActionState, useEffect, useRef, useState, type RefObject } from "react";
import { checkActiveCustomSoloQuestAction, shouldReloadCustomSoloAfterCheck } from "@/lib/mobile-web-active-solo-check";
import type { SoloCheckActionResult } from "@/lib/solo-check-result";
import { useOfficialSoloCheckAction } from "./official-solo-check-action";
import { SoloCompletionCelebration } from "./solo-completion-celebration";
import { SoloCheckFeedback } from "./solo-check-feedback";

const initialState: SoloCheckActionResult = { status: "idle", completion: null, message: null, error: null };

function Submit({ pending, buttonRef }: { pending: boolean; buttonRef: RefObject<HTMLButtonElement | null> }) {
  return (
    <button ref={buttonRef} className={pending ? "sqc-refresh spinning" : "sqc-refresh"} type="submit" disabled={pending} aria-label="Refresh active Solo Side Quest">
      <svg className="sqc-refresh-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M17.65 6.35C16.2 4.9 14.21 4 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35Z" />
      </svg>
    </button>
  );
}

export default function ActiveSoloActions({ checkMode = "official" }: { checkMode?: "official" | "custom" }) {
  const officialCheckAction = useOfficialSoloCheckAction();
  const checkAction = checkMode === "custom" ? checkActiveCustomSoloQuestAction : officialCheckAction;
  const [state, formAction, pending] = useActionState(checkAction, initialState);
  const [dismissedCompletionId, setDismissedCompletionId] = useState<string | null>(null);
  const checkButtonRef = useRef<HTMLButtonElement>(null);
  const completion = state.status === "completed" && state.completion.challengeId !== dismissedCompletionId
    ? state.completion
    : null;

  useEffect(() => {
    if (checkMode === "custom" && (state.status === "checked" || state.status === "completed") && shouldReloadCustomSoloAfterCheck(state)) {
      window.location.reload();
    }
  }, [checkMode, state]);

  return (
    <>
      <form className="sqc-refresh-form" action={formAction}><Submit pending={pending} buttonRef={checkButtonRef} /></form>
      <SoloCheckFeedback result={state} />
      {completion ? (
        <SoloCompletionCelebration
          completion={completion}
          returnFocusRef={checkButtonRef}
          onClose={() => {
            setDismissedCompletionId(completion.challengeId);
            if (checkMode === "custom") window.location.reload();
          }}
        />
      ) : null}
    </>
  );
}
