import { getGroupQuestDetailHref } from "./groupquest-edit-access";
import { getStoredGroupQuests, hasObjectionablePublicGroupQuestMetadata, type ServerGroupQuest } from "./groupquests";

const REPORT_KEYS = ["sqcContentReports", "sqcCreatorReports"] as const;
const RETAINED_PER_KEY = 12;
export const MODERATION_REPORT_PAGE_SIZE = 20;
const TARGET_ID = /^[A-Za-z0-9][A-Za-z0-9_./:-]{0,119}$/;
const CONTROL_CHARACTER = /[\u0000-\u001F\u007F]/;

type ReportKey = typeof REPORT_KEYS[number];
type ReportUser = { id: string; privateMetadata: unknown };

type ModerationReport = {
  id: string;
  kind: "content" | "creator";
  submittedAt: string;
  reporterUserId: string;
  targetOwnerUserId: string;
  targetId: string;
  reason: string;
  source: "website" | "mobile";
};

type ReviewTarget = { label: string; href: string } | null;

export type ModerationReportQueue = {
  page: number;
  pageCount: number;
  count: number;
  duplicateCount: number;
  conflictCount: number;
  invalidCount: number;
  reports: (ModerationReport & { key: string; reviewTarget: ReviewTarget })[];
};

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function boundedText(value: unknown, min: number, max: number): value is string {
  return typeof value === "string" && value.length >= min && value.length <= max && value === value.trim() && !CONTROL_CHARACTER.test(value);
}

function isCanonicalTimestamp(value: unknown): value is string {
  if (!boundedText(value, 24, 24)) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value;
}

function parseReport(key: ReportKey, value: unknown, reporterUserId: string): ModerationReport | null {
  const entry = record(value);
  if (!entry || !boundedText(reporterUserId, 1, 120) || entry.reporterUserId !== reporterUserId
    || !boundedText(entry.id, 1, 160) || !isCanonicalTimestamp(entry.submittedAt)
    || !boundedText(entry.targetOwnerUserId, 1, 120) || entry.targetOwnerUserId === reporterUserId
    || !boundedText(entry.reason, 3, 500) || (entry.source !== "website" && entry.source !== "mobile")) return null;

  const kind = key === "sqcContentReports" ? "content" : "creator";
  if (kind === "content" ? entry.targetType !== "community-multiplayer" : entry.targetType !== "community-creator" || entry.evidenceTargetType !== "community-multiplayer") return null;
  const targetId = kind === "content" ? entry.targetId : entry.evidenceTargetId;
  if (typeof targetId !== "string" || !TARGET_ID.test(targetId) || targetId.startsWith("official-")) return null;

  // Only the existing typed report fields are projected, never the surrounding
  // private metadata or an arbitrary additional property on a retained row.
  return { id: entry.id, kind, submittedAt: entry.submittedAt, reporterUserId, targetOwnerUserId: entry.targetOwnerUserId, targetId, reason: entry.reason, source: entry.source };
}

function reportIdentity(report: ModerationReport) {
  return JSON.stringify([report.kind, report.reporterUserId, report.id]);
}

function requestedPage(value: unknown, pageCount: number) {
  if (typeof value !== "string" || !/^[1-9]\d{0,7}$/.test(value)) return 1;
  return Math.min(Number(value), pageCount);
}

/** Read-only projection of the already selected protected admin user snapshot. */
export function buildModerationReportQueue(users: readonly ReportUser[], rawPage: unknown): ModerationReportQueue {
  const reportsByIdentity = new Map<string, ModerationReport | null>();
  let duplicateCount = 0;
  let conflictCount = 0;
  let invalidCount = 0;
  for (const user of users) {
    const metadata = record(user.privateMetadata);
    for (const key of REPORT_KEYS) {
      const entries = metadata?.[key];
      if (entries === undefined) continue;
      if (!Array.isArray(entries)) { invalidCount++; continue; }
      // The existing writer retains at most twelve reports per key and user.
      // Do not turn malformed oversized legacy metadata into an export path.
      invalidCount += Math.max(0, entries.length - RETAINED_PER_KEY);
      for (const entry of entries.slice(-RETAINED_PER_KEY)) {
        const report = parseReport(key, entry, user.id);
        if (!report) { invalidCount++; continue; }
        const identity = reportIdentity(report);
        const previous = reportsByIdentity.get(identity);
        if (previous === null) continue;
        if (previous && JSON.stringify(previous) !== JSON.stringify(report)) {
          reportsByIdentity.set(identity, null);
          conflictCount++;
        } else if (previous) duplicateCount++;
        else reportsByIdentity.set(identity, report);
      }
    }
  }

  const retained = [...reportsByIdentity.values()].filter((report): report is ModerationReport => report !== null)
    .sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt) || reportIdentity(a).localeCompare(reportIdentity(b)));
  const count = retained.length;
  const pageCount = Math.max(1, Math.ceil(count / MODERATION_REPORT_PAGE_SIZE));
  const page = requestedPage(rawPage, pageCount);
  const visible = retained.slice((page - 1) * MODERATION_REPORT_PAGE_SIZE, page * MODERATION_REPORT_PAGE_SIZE);

  // Resolve only selected page targets from the same existing snapshot. Never
  // link a replica, missing/changed owner, private row or competing owner claim.
  const targetIds = new Set(visible.map(report => report.targetId));
  const canonicalById = new Map<string, { ownerId: string; quest: ServerGroupQuest | null; explicitPublic: boolean }[]>();
  if (targetIds.size) {
    for (const user of users) {
      const rawQuests = record(user.privateMetadata)?.sqcGroupQuests;
      if (!Array.isArray(rawQuests)) continue;
      for (const value of rawQuests) {
        const rawQuest = record(value);
        if (!rawQuest || typeof rawQuest.id !== "string" || !targetIds.has(rawQuest.id) || rawQuest.hostUserId !== user.id) continue;
        const existing = canonicalById.get(rawQuest.id) ?? [];
        // The general catalog normalizer can default absent visibility to
        // public. The operator link requires explicit current public evidence.
        const quest = getStoredGroupQuests({ sqcGroupQuests: [rawQuest] })[0] ?? null;
        existing.push({ ownerId: user.id, quest, explicitPublic: rawQuest.inviteMode === "public" && (rawQuest.official === undefined || rawQuest.official === false) });
        canonicalById.set(rawQuest.id, existing);
      }
    }
  }
  const reviewTarget = (report: ModerationReport): ReviewTarget => {
    const matches = canonicalById.get(report.targetId) ?? [];
    if (matches.length !== 1) return null;
    const { ownerId, quest, explicitPublic } = matches[0];
    if (ownerId !== report.targetOwnerUserId || !quest || !explicitPublic || quest.official || quest.inviteMode !== "public" || hasObjectionablePublicGroupQuestMetadata(quest)) return null;
    return { label: quest.name, href: getGroupQuestDetailHref(quest.id) };
  };
  return { page, pageCount, count, duplicateCount, conflictCount, invalidCount,
    reports: visible.map(report => ({ ...report, key: reportIdentity(report), reviewTarget: reviewTarget(report) })) };
}
