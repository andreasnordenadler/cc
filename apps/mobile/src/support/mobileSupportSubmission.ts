import type { MobileSupportMessage } from "../types/sqc";

export const MOBILE_SUPPORT_UNCONFIRMED = "Could not confirm your support message. Your draft is still here. Check the Help & Support conversation before sending again.";

export class MobileSupportRefusal extends Error {}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
}

export function knownMobileSupportRefusal(status: number, payload: unknown): string | null {
  const result = record(payload);
  if (result?.apiVersion !== 1 || result.ok !== false) return null;
  if (status === 401 && result.authenticated === false && result.message === "Sign in before sending a support message.") {
    return result.message;
  }
  if (status === 400 && result.authenticated === true && (result.message === "Send a short support message."
    || result.message === "Write a little more so the support note is useful.")) {
    return result.message;
  }
  return null;
}

export function confirmedMobileSupportReceipt(payload: unknown, submittedMessage: string): MobileSupportMessage | null {
  const result = record(payload);
  const receipt = record(result?.supportMessage);
  // Match the live mobile support route's acknowledged submission shape and
  // its existing 2400-character server bound, not a generic HTTP success.
  if (result?.apiVersion !== 1 || result.authenticated !== true || result.ok !== true
    || typeof result.submittedAt !== "string" || !Number.isFinite(Date.parse(result.submittedAt))
    || !receipt || typeof receipt.id !== "string" || !receipt.id.trim()
    || receipt.at !== result.submittedAt || typeof receipt.message !== "string" || !receipt.message.trim()
    || receipt.message !== submittedMessage.trim().slice(0, 2400) || receipt.source !== "mobile") {
    return null;
  }
  return { id: receipt.id, at: result.submittedAt, message: receipt.message, source: "mobile" };
}
