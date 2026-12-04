"use client";

import { useId, useRef, useState, type RefObject } from "react";
import { getCommunitySoloDetailHref, getCommunitySoloPickState } from "@/lib/mobile-web-parity-actions";
import AccessibleModalDialog from "./accessible-modal-dialog";

export function CommunitySoloPickControls({
  state,
  busy,
  error,
  isConfirming,
  onPick,
  onOpen,
  onDismiss,
  openerRef,
  dialogId,
}: {
  state: ReturnType<typeof getCommunitySoloPickState>;
  busy: boolean;
  error: string;
  isConfirming: boolean;
  onPick: () => void;
  onOpen: () => void;
  onDismiss: () => void;
  openerRef: RefObject<HTMLButtonElement | null>;
  dialogId: string;
}) {
  if (state.kind === "signed-out" || state.kind === "active") {
    return <a href={state.href} className="sqc-detail-primary-button">{state.label}</a>;
  }

  const confirmingSwitch = state.kind === "switch" && isConfirming;
  return (
    <>
      <button ref={openerRef} className="sqc-detail-primary-button" disabled={busy} onClick={state.kind === "switch" ? onOpen : onPick} type="button">
        {busy ? "Picking…" : state.label}
      </button>
      {!confirmingSwitch && error ? <p className="groupquest-join-error" role="alert">{error}</p> : null}
      {confirmingSwitch ? (
        <AccessibleModalDialog
          className="quest-switch-dialog"
          labelledBy={`${dialogId}-title`}
          describedBy={`${dialogId}-copy`}
          onDismiss={() => { if (!busy) onDismiss(); }}
          returnFocusRef={openerRef}
        >
          <span className="eyebrow">Switch active Side Quest?</span>
          <h2 id={`${dialogId}-title`}>Replace your current Side Quest?</h2>
          <p id={`${dialogId}-copy`}>
            Starting this Side Quest changes which rules Side Quest Chess checks after your next public game. Your existing quest stays available.
          </p>
          {error ? <p className="groupquest-join-error" role="alert">{error}</p> : null}
          <div className="sqc-action-pair">
            <button data-dialog-initial-focus type="button" className="sqc-secondary-action" disabled={busy} onClick={onDismiss}>Keep current Side Quest</button>
            <button type="button" className="sqc-primary-action" disabled={busy} onClick={onPick}>{busy ? "Switching…" : "Switch Side Quest"}</button>
          </div>
        </AccessibleModalDialog>
      ) : null}
    </>
  );
}

export default function CommunitySoloPickControl({
  questId,
  signedIn,
  activeQuestId,
  detailHref,
}: {
  questId: string;
  signedIn: boolean;
  activeQuestId?: string | null;
  detailHref?: string;
}) {
  const state = getCommunitySoloPickState({ questId, signedIn, activeQuestId, detailHref });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [isConfirming, setIsConfirming] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);
  const pickInFlightRef = useRef(false);
  const dialogId = useId();

  async function pick() {
    if (pickInFlightRef.current || (state.kind === "switch" && !isConfirming)) return;
    pickInFlightRef.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/mobile/quest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "start", challengeId: questId }),
      });
      const result = await response.json().catch(() => null) as { message?: string } | null;
      if (!response.ok) throw new Error(result?.message ?? "Could not pick this Side Quest.");
      window.location.href = getCommunitySoloDetailHref(questId, detailHref);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not pick this Side Quest.");
      pickInFlightRef.current = false;
      setBusy(false);
    }
  }

  return (
    <CommunitySoloPickControls
      state={state}
      busy={busy}
      error={error}
      isConfirming={isConfirming}
      onPick={() => void pick()}
      onOpen={() => { setError(""); setIsConfirming(true); }}
      onDismiss={() => { if (!pickInFlightRef.current) { setError(""); setIsConfirming(false); } }}
      openerRef={openerRef}
      dialogId={dialogId}
    />
  );
}
