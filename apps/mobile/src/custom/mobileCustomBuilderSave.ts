export const MOBILE_CUSTOM_BUILDER_UNCONFIRMED = "Your draft is still here. Check My Custom Side Quests before saving again.";

type SubmittedCustomQuest = {
  id: string | null;
  title: string;
  config: string;
  lifecycle: "draft" | "published";
  visibility: "private" | "public";
};

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
}

export function confirmedMobileCustomBuilderSave(value: unknown, submitted: SubmittedCustomQuest): string | null {
  const result = record(value);
  const quest = record(result?.customQuest);
  // Match the native route's success contract and its title normalization,
  // rather than treating an arbitrary successful HTTP response as a save.
  const title = submitted.title.replace(/\s+/g, " ").trim().slice(0, 80) || "Custom Side Quest";
  if (result?.apiVersion !== 1 || result.authenticated !== true || result.ok !== true || result.action !== "save"
    || !quest || typeof quest.id !== "string" || !/^custom-[a-z0-9-]+$/i.test(quest.id)
    || (submitted.id !== null && quest.id !== submitted.id) || quest.title !== title
    || quest.lifecycle !== submitted.lifecycle || quest.visibility !== submitted.visibility
    // The active native builder emits the same compact v2 configuration that
    // creation retains; the update route preserves those exact input bytes.
    || quest.config !== submitted.config) return null;
  return quest.id;
}
