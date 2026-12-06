import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import AdminModerationQueue from "../src/components/admin-moderation-queue";
import { buildModerationReportQueue, MODERATION_REPORT_PAGE_SIZE } from "../src/lib/moderation-report-queue";
import { isAdminAnalyticsViewer } from "../src/lib/analytics";

const submittedAt = "2026-12-05T12:00:00.000Z";
const reporter = "user_fixture_reporter";
const owner = "user_fixture_owner";
const target = "community-fixture-table";
function content(overrides: Record<string, unknown> = {}) {
  return { id: "content-report-fixture-1", submittedAt, reporterUserId: reporter, targetType: "community-multiplayer", targetId: target, targetOwnerUserId: owner, reason: "Review this fixture report", source: "mobile", ...overrides };
}
function creator(overrides: Record<string, unknown> = {}) {
  return { id: "creator-report-fixture-1", submittedAt, reporterUserId: reporter, targetType: "community-creator", evidenceTargetType: "community-multiplayer", evidenceTargetId: target, targetOwnerUserId: owner, reason: "Review this fixture creator report", source: "website", ...overrides };
}
function quest(overrides: Record<string, unknown> = {}) {
  return { id: target, hostUserId: owner, name: "Fixture public table", inviteMode: "public", official: false, ...overrides };
}
function user(id: string, privateMetadata: unknown) { return { id, privateMetadata }; }

test("the queue projects exactly the retained structured report fields from the actual reporter and links a unique current public target", () => {
  const queue = buildModerationReportQueue([
    user(reporter, { sqcContentReports: [content({ unrelated: "private-extra-fixture" })], sqcCreatorReports: [creator()], sqcSupportMessages: [{ message: "unrelated-support-fixture" }], secretFixture: "unrelated-private-field" }),
    user(owner, { sqcGroupQuests: [quest({ inviteKey: "private-code-fixture" })] }),
  ], undefined);
  assert.equal(queue.count, 2);
  assert.deepEqual(queue.reports.map(({ kind, targetId, targetOwnerUserId, reporterUserId, source, reviewTarget }) => ({ kind, targetId, targetOwnerUserId, reporterUserId, source, reviewTarget })), [
    { kind: "content", targetId: target, targetOwnerUserId: owner, reporterUserId: reporter, source: "mobile", reviewTarget: { label: "Fixture public table", href: `/groupquests/${target}` } },
    { kind: "creator", targetId: target, targetOwnerUserId: owner, reporterUserId: reporter, source: "website", reviewTarget: { label: "Fixture public table", href: `/groupquests/${target}` } },
  ]);
  assert.doesNotMatch(JSON.stringify(queue), /private-extra-fixture|unrelated-support-fixture|unrelated-private-field|private-code-fixture/);
});

test("duplicate identities are deduplicated and conflicting, malformed, foreign, self and stale-type reports are excluded without raw disclosure", () => {
  const queue = buildModerationReportQueue([
    user(reporter, { sqcContentReports: [content(), content(), content({ id: "conflicting" }), content({ id: "conflicting", reason: "Different reason" }), content({ id: "foreign", reporterUserId: "another-user" }), content({ id: "self", targetOwnerUserId: reporter }), content({ id: "bad-time", submittedAt: "yesterday" }), content({ id: "bad-target", targetId: "-invalid" }), content({ id: "bad-source", source: "unknown" }), content({ id: "bad-reason", reason: "x" }), content({ id: "official", targetId: "official-weekly" })], sqcCreatorReports: [creator({ evidenceTargetType: "other" })] }),
    user(owner, { sqcContentReports: "invalid-fixture-list" }),
  ], "1");
  assert.equal(queue.count, 1);
  assert.equal(queue.duplicateCount, 1);
  assert.equal(queue.conflictCount, 1);
  assert.equal(queue.invalidCount, 9);
  assert.equal(queue.reports[0].id, "content-report-fixture-1");
  assert.doesNotMatch(JSON.stringify(queue), /Different reason|another-user|invalid-fixture-list/);
});

test("per-account retention and fixed oldest-first page bounds do not become an unbounded export", () => {
  const users = Array.from({ length: 22 }, (_, i) => {
    const reporterId = `user_fixture_${i}`;
    return user(reporterId, { sqcContentReports: [content({ id: `report-${i}`, reporterUserId: reporterId, submittedAt: new Date(Date.parse(submittedAt) + i * 1000).toISOString() })] });
  }).reverse();
  const first = buildModerationReportQueue(users, ["2", "1"]);
  assert.equal(first.page, 1);
  assert.equal(first.count, 22);
  assert.equal(first.pageCount, 2);
  assert.equal(first.reports.length, MODERATION_REPORT_PAGE_SIZE);
  assert.equal(first.reports[0].id, "report-0");
  assert.equal(first.reports.at(-1)?.id, "report-19");
  const second = buildModerationReportQueue(users, "99999999");
  assert.equal(second.page, 2);
  assert.deepEqual(second.reports.map(report => report.id), ["report-20", "report-21"]);
  const oversized = buildModerationReportQueue([user(reporter, { sqcContentReports: Array.from({ length: 15 }, (_, i) => content({ id: `old-${i}` })) })], "1");
  assert.equal(oversized.count, 12);
  assert.equal(oversized.invalidCount, 3);
  assert.equal(oversized.reports.some(report => report.id === "old-0"), false);
});

test("report review links refuse replicas, owner changes, duplicate canonical claims, nonpublic or unavailable targets", () => {
  const source = user(reporter, { sqcContentReports: [content()] });
  for (const targets of [
    [],
    [user("replica-user", { sqcGroupQuests: [quest()] })],
    [user("different-owner", { sqcGroupQuests: [quest({ hostUserId: "different-owner" })] })],
    [user(owner, { sqcGroupQuests: [quest(), quest()] })],
    [user(owner, { sqcGroupQuests: [quest()] }), user("conflict-owner", { sqcGroupQuests: [quest({ hostUserId: "conflict-owner" })] })],
    [user(owner, { sqcGroupQuests: [quest({ inviteMode: "private-key", inviteKey: "private-code-fixture", name: "Private fixture name" })] })],
    [user(owner, { sqcGroupQuests: [quest({ inviteMode: undefined })] })],
    [user(owner, { sqcGroupQuests: [quest({ official: "unknown" })] })],
    [user(owner, { sqcGroupQuests: [quest({ official: true })] })],
  ]) {
    const queue = buildModerationReportQueue([source, ...targets], "1");
    assert.equal(queue.count, 1);
    assert.equal(queue.reports[0].reviewTarget, null);
    assert.doesNotMatch(JSON.stringify(queue), /Private fixture name|private-code-fixture/);
  }
});

test("the protected review pane renders report text as text, has bounded page navigation, and exposes no mutation or export control", () => {
  const users = Array.from({ length: 21 }, (_, i) => {
    const id = `fixture-user-${i}`;
    return user(id, { sqcCreatorReports: [creator({ id: `review-${i}`, reporterUserId: id, reason: `Fixture report ${i} <script>inert</script>`, submittedAt: new Date(Date.parse(submittedAt) + i * 1000).toISOString() })] });
  });
  const html = renderToStaticMarkup(createElement(AdminModerationQueue, { queue: buildModerationReportQueue(users, "1") }));
  assert.match(html, /Structured Community safety reports/);
  assert.match(html, /submitted allegations, not confirmed violations/);
  assert.match(html, /No private, removed or conflicting target is linked/);
  assert.match(html, /absence|no disposition state|no disposition/i);
  assert.match(html, /&lt;script&gt;inert&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>|Fixture report 20 |<form|<button|download=/);
  assert.match(html, /href="\/admin\/analytics\?reportPage=2#moderation-reports"/);
  assert.doesNotMatch(html, /href="\/groupquests\//);
});

test("the actual analytics route builds the report pane only for its resolved existing admin identity after the existing access test", () => {
  const source = readFileSync(new URL("../src/app/admin/analytics/page.tsx", import.meta.url), "utf8");
  const guard = source.indexOf("const canReviewReports = isAdminAnalyticsViewer(viewer);");
  const denied = source.indexOf("if (!canView)");
  const users = source.indexOf("const firstPage = await client.users.getUserList");
  const projection = source.indexOf("const moderationReports = canReviewReports ? buildModerationReportQueue(users, (await searchParams).reportPage) : null;");
  assert.ok(guard >= 0 && denied > guard && users > denied && projection > users);
  assert.match(source, /const canView = canReviewReports \|\| isAllowedAdminEmail\(claimEmail\)/);
  assert.match(source, /\{moderationReports \? <AdminModerationQueue queue=\{moderationReports\} \/> : null\}/);
  assert.match(source, /robots: \{ index: false, follow: false \}/);
  const component = readFileSync(new URL("../src/components/admin-moderation-queue.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(component, /["']use client["']|["']use server["']|fetch\(|updateUserMetadata|deleteUser|dangerouslySetInnerHTML/);
  assert.match(component, /<Link prefetch=\{false\}/);
});

test("actual protected page admission never projects reports for a denied or claim-only viewer", async () => {
  const source = ts.createSourceFile("page.tsx", readFileSync(new URL("../src/app/admin/analytics/page.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const page = source.statements.find((statement): statement is ts.FunctionDeclaration => ts.isFunctionDeclaration(statement) && statement.name?.text === "AdminAnalyticsPage");
  assert.ok(page?.body);
  const projection = page.body.statements.findIndex(statement => ts.isVariableStatement(statement) && statement.declarationList.declarations.some(declaration => ts.isIdentifier(declaration.name) && declaration.name.text === "moderationReports"));
  assert.ok(projection >= 0);
  // Execute just the actual page admission and existing user-read prefix with
  // inert dependencies; never call an actual Clerk or server endpoint.
  const prefix = page.body.statements.slice(0, projection + 1).map(statement => statement.getText(source)).join("\n");
  const compiled = ts.transpileModule(`async function enter(searchParams: Promise<{ reportPage?: string }>) { ${prefix}\nreturn moderationReports; }`, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React } }).outputText;
  const createEntry = new Function("React", "Link", "auth", "currentUser", "getEmailFromClaims", "isAdminAnalyticsViewer", "isAllowedAdminEmail", "clerkClient", "buildModerationReportQueue", `${compiled}\nreturn enter;`);

  const fixtureUsers = [user(reporter, { sqcContentReports: [content()] }), user(owner, { sqcGroupQuests: [quest()] })];
  for (const [viewer, claimAllows, expectedReads, expectedProjections] of [
    [null, false, 0, 0],
    [null, true, 1, 0],
    [{ privateMetadata: { sqcAdmin: true } }, false, 1, 1],
  ] as const) {
    // The existing analytics loop also reads an empty terminal page after the
    // first page; count only the expected client admission, not its pages.
    let clientAdmissions = 0;
    let projections = 0;
    const entry = createEntry(React, "a", async () => ({ sessionClaims: {} }), async () => viewer, () => "claim-fixture", (candidate: Parameters<typeof isAdminAnalyticsViewer>[0]) => isAdminAnalyticsViewer(candidate, ""), () => claimAllows,
      async () => { clientAdmissions++; return { users: { getUserList: async ({ offset }: { offset: number }) => ({ data: offset === 0 ? fixtureUsers : [] }) } }; },
      (users: typeof fixtureUsers, rawPage: unknown) => { projections++; return buildModerationReportQueue(users, rawPage); });
    const result = await entry(Promise.resolve({ reportPage: "1" }));
    assert.equal(clientAdmissions, expectedReads);
    assert.equal(projections, expectedProjections);
    if (expectedProjections) assert.equal(result.count, 1);
    else if (claimAllows) assert.equal(result, null);
    else assert.match(renderToStaticMarkup(result), /Admin access needed/);
  }
});
