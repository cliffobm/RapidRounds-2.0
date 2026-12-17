import type { AttemptRecord } from '@/lib/learning/attempt-history'
import {
  caseResultHref,
  reviewCaseRecords,
} from '@/lib/learning/case-review-journey'
import type { RemediationPackId } from '@/lib/learning/remediation-types'
import type { RemediationSession } from '@/lib/learning/remediation-pathway'

export default function CaseReviewRecords({
  packId,
  attempts,
  session,
}: {
  packId: RemediationPackId
  attempts: readonly AttemptRecord[]
  session: RemediationSession | null
}) {
  const records = reviewCaseRecords(packId, attempts, session)
  if (!records.before && !records.after) return null
  return (
    <details className="progress-history-method">
      <summary>Case and review records</summary>
      {records.before ? (
        <div>
          <h4>Earlier case feedback</h4>
          <p>
            {records.before.title} · {records.before.variant} ·{' '}
            {records.before.mode === 'check' ? 'Independent' : 'Guided'} ·{' '}
            {records.before.correct} of {records.before.answered} decisions
            fully correct.
          </p>
          <p>
            <time dateTime={records.before.completedAt!}>
              {new Date(records.before.completedAt!).toLocaleString()}
            </time>
          </p>
          <a className="text-link" href={caseResultHref(records.before)}>
            View recorded case feedback →
          </a>
        </div>
      ) : null}
      {records.after ? (
        <div>
          <h4>Later independent case</h4>
          <p>
            {records.after.title} · {records.after.variant} ·{' '}
            {records.after.correct} of {records.after.answered} decisions fully
            correct.
          </p>
          <p>
            <time dateTime={records.after.completedAt!}>
              {new Date(records.after.completedAt!).toLocaleString()}
            </time>
          </p>
          <a className="text-link" href={caseResultHref(records.after)}>
            View later case feedback →
          </a>
        </div>
      ) : null}
      <p>
        These are related records in your available history. Guided review, the
        delayed recheck and case results stay separate. Another case version can
        be familiar; these records do not establish improvement or clinical
        competence.
      </p>
    </details>
  )
}
