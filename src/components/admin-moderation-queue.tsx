import Link from "next/link";
import type { ModerationReportQueue } from "@/lib/moderation-report-queue";

function pageHref(page: number) {
  return `/admin/analytics?reportPage=${page}#moderation-reports`;
}

export default function AdminModerationQueue({ queue }: { queue: ModerationReportQueue }) {
  return (
    <section className="mission-card" id="moderation-reports" aria-labelledby="moderation-reports-title">
      <div className="section-head">
        <div>
          <span className="eyebrow">Operator review</span>
          <h2 id="moderation-reports-title">Structured Community safety reports</h2>
          <p>Review retained Multiplayer Side Quest and creator reports, oldest first. These are submitted allegations, not confirmed violations. Community Solo support notes remain in the support inbox below.</p>
        </div>
      </div>
      <p>{queue.count} distinct retained report{queue.count === 1 ? "" : "s"}. This view has no disposition state, automatic response or removal action. Review the reported target; disposition and removal require separately approved operator procedures. Viewing a report does not mark it resolved.</p>
      <p className="microcopy">Reports are stored with the reporting account under the existing retention limits. This is not a permanent archive or a guarantee of response timing.</p>
      {queue.duplicateCount || queue.conflictCount || queue.invalidCount ? (
        <p role="status">Excluded from this view: {queue.duplicateCount} duplicate row{queue.duplicateCount === 1 ? "" : "s"}, {queue.conflictCount} conflicting report identit{queue.conflictCount === 1 ? "y" : "ies"}, {queue.invalidCount} invalid or over-limit row{queue.invalidCount === 1 ? "" : "s"}. These counts may require separate operator review.</p>
      ) : null}
      {queue.reports.length ? (
        <ol className="support-thread-list">
          {queue.reports.map(report => (
            <li className="support-thread-card" key={report.key}>
              <div className="support-thread-head">
                <div>
                  <span>{report.kind === "content" ? "Multiplayer Side Quest report" : "Community creator report"} · {report.source}</span>
                  <h3>{report.targetId}</h3>
                </div>
                <time dateTime={report.submittedAt}>{report.submittedAt}</time>
              </div>
              <p><strong>Report ID:</strong> {report.id}</p>
              <p><strong>Reported creator ID:</strong> {report.targetOwnerUserId}</p>
              <p><strong>Reporter ID:</strong> {report.reporterUserId}</p>
              <div className="support-thread-messages"><strong>Reported reason</strong><p>{report.reason}</p></div>
              {report.reviewTarget ? (
                <div className="button-row">
                  <Link prefetch={false} className="button secondary" href={report.reviewTarget.href}>Review reported public quest: {report.reviewTarget.label}</Link>
                </div>
              ) : <p>The retained report identifies this target, but a matching publicly reviewable canonical quest could not be confirmed from this snapshot. No private, removed or conflicting target is linked.</p>}
            </li>
          ))}
        </ol>
      ) : <p>No valid structured reports are retained for this view.</p>}
      {queue.pageCount > 1 ? (
        <nav className="button-row" aria-label="Moderation report pages">
          {queue.page > 1 ? <Link prefetch={false} className="button secondary" href={pageHref(queue.page - 1)}>Previous report page</Link> : null}
          <span>Page {queue.page} of {queue.pageCount}</span>
          {queue.page < queue.pageCount ? <Link prefetch={false} className="button secondary" href={pageHref(queue.page + 1)}>Next report page</Link> : null}
        </nav>
      ) : null}
    </section>
  );
}
