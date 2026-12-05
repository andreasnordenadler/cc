"use client";

import { useState } from "react";

const CONFIRMATION = "DELETE MY ACCOUNT";
const APPLE_REVOCATION_HELP = "https://support.apple.com/en-us/102571";

export function AccountDeletedGuidance({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="sqc-input-stack">
      <p role="status">Your Side Quest Chess account was deleted.</p>
      <p>If you used Sign in with Apple, we did not automatically revoke Apple’s separate app authorization. To remove it, open Apple Account settings (Settings → your name on iPhone or iPad), select Sign in with Apple, choose Side Quest Chess, and stop using Sign in with Apple for this app. This is separate from account deletion.</p>
      <a href={APPLE_REVOCATION_HELP} target="_blank" rel="noopener noreferrer">Apple’s instructions for removing app access (opens a new tab)</a>
      <button type="button" className="sqc-logout-button" onClick={onContinue}>Return to Home</button>
    </div>
  );
}

export default function DeleteAccountControl() {
  const [expanded, setExpanded] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);

  async function deleteAccount() {
    if (confirmation !== CONFIRMATION || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ confirmation }),
      });
      const payload = await response.json() as { ok?: boolean; code?: string; message?: string } | null;
      if (!response.ok) throw new Error(payload?.message || "Account deletion failed.");
      if (payload?.ok !== true || payload.code !== "account_deleted") {
        throw new Error("Account deletion could not be confirmed. Check your account before trying again.");
      }
      setDeleted(true);
      setConfirmation("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Account deletion failed. Please try again.");
      setBusy(false);
    }
  }

  return (
    <section className="sqc-username-editor-card" aria-labelledby="delete-account-title">
      <p className="sqc-account-kicker">Danger zone</p>
      <h2 id="delete-account-title">Delete account</h2>
      {deleted ? (
        <AccountDeletedGuidance onContinue={() => window.location.assign("/?accountDeleted=1")} />
      ) : (
        <>
          <p>Permanently deletes your Side Quest Chess account profile, saved progress, custom Side Quests, and Clerk sign-in. Previously shared public proof links are not revoked, and public game records remain at Lichess or Chess.com. This cannot be undone.</p>
          {expanded ? (
            <div className="sqc-input-stack">
              <label className="sqc-form-row">
                <span>Type <strong>{CONFIRMATION}</strong> to confirm</span>
                <input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="off" />
              </label>
              {error ? <p role="alert">{error}</p> : null}
              <button className="sqc-logout-button" type="button" disabled={confirmation !== CONFIRMATION || busy} onClick={() => void deleteAccount()}>
                {busy ? "Deleting…" : "Permanently delete account"}
              </button>
              <button type="button" onClick={() => { setExpanded(false); setConfirmation(""); setError(null); }}>Cancel</button>
            </div>
          ) : (
            <button className="sqc-logout-button" type="button" onClick={() => setExpanded(true)}>Delete account</button>
          )}
        </>
      )}
    </section>
  );
}
