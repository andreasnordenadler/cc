import type { MobileAccountResponse, MobileAccountState } from "../types/sqc";

type ProofAction = "check" | "submit";
type Receipt = NonNullable<MobileAccountState["latestReceipt"]>;

function freshReceipt(account: MobileAccountResponse | null | void, previous: Receipt | null, challengeId: string, action: ProofAction): Receipt | null {
  const receipt = account?.authenticated === true ? account.latestReceipt : null;
  if (!receipt || receipt.challengeId !== challengeId || !receipt.id || !receipt.provider || !receipt.checkedAt) return null;
  if (!["passed", "failed", "pending"].includes(receipt.status ?? "")) return null;
  const checkedAt = Date.parse(receipt.checkedAt);
  const previousCheckedAt = Date.parse(previous?.checkedAt ?? "");
  if (!Number.isFinite(checkedAt) || receipt.id === previous?.id || (Number.isFinite(previousCheckedAt) && checkedAt <= previousCheckedAt)) return null;

  // The current mobile route stamps latest-game and submitted-game attempts differently.
  const prefix = `${challengeId}:${receipt.provider}:`;
  if (action === "submit") return receipt.id === `${prefix}submitted:${receipt.checkedAt}` ? receipt : null;
  const latestPrefix = `${prefix}${receipt.checkedAt}:`;
  return receipt.id.startsWith(latestPrefix) && /^\d+$/.test(receipt.id.slice(latestPrefix.length)) ? receipt : null;
}

export async function resolveMobileSoloProofFeedback({ acknowledgement, challengeId, action, previousReceipt, refreshAccount, formatReceipt }: {
  acknowledgement: unknown;
  challengeId: string;
  action: ProofAction;
  previousReceipt: Receipt | null;
  refreshAccount: () => void | MobileAccountResponse | null | Promise<void | MobileAccountResponse | null>;
  formatReceipt: (receipt: Receipt) => string;
}): Promise<string> {
  const ack = acknowledgement && typeof acknowledgement === "object" ? acknowledgement as Record<string, unknown> : null;
  const passMessage = action === "check" ? "Quest completed." : "Quest completed from submitted game.";
  const checkMessage = action === "check" ? "Latest-game check done." : "Submitted game checked.";
  if (ack?.apiVersion !== 1 || ack.authenticated !== true || ack.ok !== true || ack.action !== action || ack.challengeId !== challengeId || (ack.message !== passMessage && ack.message !== checkMessage)) {
    throw new Error("Could not confirm this proof check. Refresh your account before checking again.");
  }

  // The mutation was acknowledged; a later account-read failure is not a failed proof.
  let receipt: Receipt | null = null;
  try {
    receipt = freshReceipt(await refreshAccount(), previousReceipt, challengeId, action);
  } catch { /* The exact acknowledgement remains valid. */ }

  if (ack.message === passMessage) {
    return receipt?.status === "passed" ? formatReceipt(receipt) : "Quest completed. Your proof is saved; refresh your account to view it.";
  }
  if (receipt && receipt.status !== "passed") return formatReceipt(receipt);
  return "Proof check acknowledged. The latest result has not synced to your account yet. Refresh your account before checking again.";
}
