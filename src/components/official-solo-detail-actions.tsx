"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { startChallenge } from "@/app/actions";
import type { SoloCheckActionResult } from "@/lib/solo-check-result";
import { useOfficialSoloCheckAction } from "./official-solo-check-action";
import { SoloCheckFeedback } from "./solo-check-feedback";
import AccessibleModalDialog from "./accessible-modal-dialog";

const initialCheckState: SoloCheckActionResult = { status: "idle", completion: null, message: null, error: null };

type StartControlProps = {
  challengeId: string;
  activeChallengeTitle?: string | null;
};

function StartSubmit({ switching = false }: { switching?: boolean }) {
  const { pending } = useFormStatus();
  const idleLabel = switching ? "Switch Side Quest" : "Start this Side Quest";

  return (
    <button type="submit" className="sqc-primary-action" disabled={pending} aria-disabled={pending}>
      {pending ? "Starting Side Quest…" : idleLabel}
    </button>
  );
}

function CheckSubmit() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" className="sqc-primary-action" disabled={pending} aria-disabled={pending}>
      {pending ? "Checking latest game…" : "Check my latest game"}
    </button>
  );
}

export function OfficialSoloStartControl({ challengeId, activeChallengeTitle }: StartControlProps) {
  const [isConfirmingSwitch, setIsConfirmingSwitch] = useState(false);
  const openSwitchDialogRef = useRef<HTMLButtonElement>(null);

  if (!activeChallengeTitle) {
    return (
      <form action={startChallenge}>
        <input type="hidden" name="challengeId" value={challengeId} />
        <StartSubmit />
      </form>
    );
  }

  return (
    <>
      <button ref={openSwitchDialogRef} type="button" className="sqc-primary-action" onClick={() => setIsConfirmingSwitch(true)}>
        Start this Side Quest
      </button>
      {isConfirmingSwitch ? (
        <AccessibleModalDialog
          className="quest-switch-dialog"
          labelledBy="official-solo-switch-title"
          describedBy="official-solo-switch-copy"
          onDismiss={() => setIsConfirmingSwitch(false)}
          returnFocusRef={openSwitchDialogRef}
        >
          <span className="eyebrow">Switch active Side Quest?</span>
          <h2 id="official-solo-switch-title">Replace {activeChallengeTitle}?</h2>
          <p id="official-solo-switch-copy">
            Starting this Side Quest changes which rules Side Quest Chess checks after your next public game. Your existing quest stays available.
          </p>
          <div className="sqc-action-pair">
            <button data-dialog-initial-focus type="button" className="sqc-secondary-action" onClick={() => setIsConfirmingSwitch(false)}>
              Keep current Side Quest
            </button>
            <form action={startChallenge}>
              <input type="hidden" name="challengeId" value={challengeId} />
              <StartSubmit switching />
            </form>
          </div>
        </AccessibleModalDialog>
      ) : null}
    </>
  );
}

export function OfficialSoloCheckControl() {
  const officialCheckAction = useOfficialSoloCheckAction();
  const [state, formAction] = useActionState(officialCheckAction, initialCheckState);

  return (
    <>
      <form action={formAction}>
        <CheckSubmit />
      </form>
      <SoloCheckFeedback result={state} />
    </>
  );
}

export default function OfficialSoloDetailActions({
  mode,
  challengeId,
  activeChallengeTitle,
}: StartControlProps & { mode: "start" | "check" }) {
  return mode === "check"
    ? <OfficialSoloCheckControl />
    : <OfficialSoloStartControl challengeId={challengeId} activeChallengeTitle={activeChallengeTitle} />;
}
