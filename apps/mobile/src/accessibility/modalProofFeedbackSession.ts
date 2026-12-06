import { getMobileActionFeedbackAnnouncement } from "./actionFeedbackAnnouncement";

type ProofFeedback = { busy: boolean; message: string | null; error: string | null };

// Only an explicitly requested check in the currently open detail modal may
// announce its result. An old request cannot announce after a close/reopen.
export function createModalProofFeedbackSession() {
  let open = false;
  let pending: symbol | null = null;

  return {
    open() { open = true; pending = null; },
    close() { open = false; pending = null; },
    begin() {
      if (!open || pending) return null;
      pending = Symbol("proof check");
      return pending;
    },
    complete(token: symbol, platform: string, feedback?: ProofFeedback) {
      if (!open || pending !== token) return null;
      pending = null;
      const message = feedback && !feedback.busy ? feedback.error ?? feedback.message : null;
      return message ? getMobileActionFeedbackAnnouncement(platform, message) : null;
    },
  };
}
