import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { AttemptRecord } from '@/lib/learning/attempt-history'
import {
  learningEvidence,
  learningEvidenceRules,
} from '@/lib/learning/learning-evidence'
import { medicationReviewEvidence } from '@/lib/learning/medication-review-evidence'
import {
  loadRemediationSession,
  remediationSummary,
  type RemediationSession,
} from '@/lib/learning/remediation'

const labels = {
  insufficient: 'Not enough evidence',
  improving: 'Improving',
  maintaining: 'Maintaining',
  'possible-decline': 'Possible decline',
} as const
const credit = (value: number) => Number(value.toFixed(1))

function ReviewStatus() {
  const [session, setSession] = useState<RemediationSession | null>(null)
  const [now, setNow] = useState(() => new Date().toISOString())
  useEffect(() => {
    let timer: number | undefined
    const refresh = () => {
      const saved = loadRemediationSession()
      setSession(saved)
      setNow(new Date().toISOString())
      window.clearTimeout(timer)
      if (saved?.dueAt && Date.parse(saved.dueAt) > Date.now())
        timer = window.setTimeout(
          refresh,
          Math.min(Date.parse(saved.dueAt) - Date.now(), 2_147_483_647)
        )
    }
    refresh()
    window.addEventListener('rapidrounds-progress', refresh)
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('rapidrounds-progress', refresh)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  if (!session) return null
  const summary = remediationSummary(session, now)
  return (
    <div className="learning-next-step">
      <p className="eyebrow">YOUR FOCUSED REVIEW</p>
      <h3>Opioids, sedation and breathing</h3>
      <p>
        {summary.complete
          ? `Review finished: ${summary.earned} of ${summary.possible} answers correct. Later recheck: ${summary.recheck === 'correct' ? 'correct' : 'needs review'}.`
          : summary.waiting && summary.dueAt
            ? `8 decisions completed. Recheck opens ${new Date(summary.dueAt).toLocaleString()}.`
            : summary.recheck === 'due'
              ? 'Your different-patient recheck is ready.'
              : `${summary.answered} of ${summary.total} decisions completed.`}
      </p>
      {/* Read saved browser checkpoints on a fresh route load. A prefetched
          transition must not strand a learner on the due-recheck card. */}
      <a className="rr-button-secondary" href="/review/medication-safety">
        {summary.complete
          ? 'Review your answers →'
          : summary.recheck === 'due'
            ? 'Take the recheck →'
            : summary.waiting
              ? 'View saved review →'
              : 'Continue review →'}
      </a>
      <p className="progress-local-note">
        Browser-only review. Guided results and the later recheck stay separate
        from practice trends.
      </p>
    </div>
  )
}

export default function LearningEvidenceOverview({
  attempts,
}: {
  attempts: AttemptRecord[]
}) {
  const topics = learningEvidence(attempts)
  const hasSavedReview = loadRemediationSession() !== null
  const medicationReview =
    medicationReviewEvidence(attempts)?.recommendationEligible
  return (
    <section
      className="learning-evidence"
      aria-labelledby="learning-pattern-heading"
    >
      <div className="progress-section-heading">
        <div>
          <h2 id="learning-pattern-heading">Recorded practice patterns</h2>
          <p>
            See what your recorded practice shows and choose your next step.
          </p>
        </div>
      </div>
      <ReviewStatus />
      {medicationReview && !hasSavedReview ? (
        <div className="learning-next-step">
          <p className="eyebrow">RECOMMENDED REVIEW</p>
          <h3>Medication safety</h3>
          <p>
            In the last 30 days, independent work shows missed credit on
            different opioid or sedative-safety decisions in more than one
            session. Review breathing, sedation and changing kidney function.
          </p>
          <a href="/review/medication-safety" className="rr-button">
            Review medication safety →
          </a>
        </div>
      ) : null}
      {topics.length ? (
        <div className="learning-evidence-grid">
          {topics.map((topic) => (
            <div className="learning-topic" key={topic.topicId}>
              <div className="learning-topic-heading">
                <h3>{topic.title}</h3>
                <span
                  className="learning-pattern-status"
                  data-pattern={topic.status}
                >
                  {labels[topic.status]}
                </span>
              </div>
              {topic.lastPracticedAt ? (
                <p>
                  Last recorded practice:{' '}
                  {new Date(topic.lastPracticedAt).toLocaleDateString()}.
                </p>
              ) : null}
              <p>{topic.explanation}</p>
              <dl className="learning-evidence-counts">
                <div>
                  <dt>New independent decisions</dt>
                  <dd>{topic.independentCount}</dd>
                </div>
                <div>
                  <dt>Familiar decisions</dt>
                  <dd>{topic.familiarCount}</dd>
                </div>
                <div>
                  <dt>Guided or supported</dt>
                  <dd>{topic.guidedCount}</dd>
                </div>
              </dl>
              {topic.possible > 0 ? (
                <p className="learning-credit">
                  {credit(topic.earned)} / {credit(topic.possible)} credits
                  earned on new independent decisions ({topic.percentage}%).
                  This total includes different levels; it is not a competency
                  grade.
                </p>
              ) : null}
              <details>
                <summary>Evidence and decision skills</summary>
                <p>
                  “New” means first recorded in the history currently available
                  here. Earlier exposure may not be recorded. {topic.sessions}{' '}
                  completed sessions contribute to this topic.
                </p>
                {topic.comparison ? (
                  <p>
                    {topic.comparison.context}: earlier work{' '}
                    {topic.comparison.earlier.count} decisions in{' '}
                    {topic.comparison.earlier.sessions} sessions; recent work{' '}
                    {topic.comparison.recent.count} decisions in{' '}
                    {topic.comparison.recent.sessions} sessions. Earlier:{' '}
                    {new Date(
                      topic.comparison.earlier.from
                    ).toLocaleDateString()}
                    –
                    {new Date(
                      topic.comparison.earlier.through
                    ).toLocaleDateString()}
                    . Recent:{' '}
                    {new Date(
                      topic.comparison.recent.from
                    ).toLocaleDateString()}
                    –
                    {new Date(
                      topic.comparison.recent.through
                    ).toLocaleDateString()}
                    .
                  </p>
                ) : null}
                <ul>
                  {topic.skills.map((skill) => (
                    <li key={skill.skill}>
                      {skill.title}: {credit(skill.earned)} /{' '}
                      {credit(skill.possible)} credits across {skill.count}{' '}
                      independent decisions.
                    </li>
                  ))}
                </ul>
              </details>
              <Link
                className="progress-revisit"
                href={
                  topic.topicId === 'medication-safety'
                    ? '/practice?collection=medications-safety&mode=check'
                    : `/practice?collection=${encodeURIComponent(topic.topicId)}&mode=check`
                }
              >
                Practice {topic.title.toLowerCase()} →
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <p className="learning-evidence-empty">
          Finish a new question set or case to begin building this view. Older
          summary scores stay in your history; they cannot establish
          question-level trends.
        </p>
      )}
      {!medicationReview && !hasSavedReview ? (
        <p className="learning-optional-review">
          Want a focused refresher?{' '}
          <a href="/review/medication-safety">
            Review opioids, sedation and breathing →
          </a>
        </p>
      ) : null}
      <details className="progress-history-method">
        <summary>How practice patterns work</summary>
        <p>
          Patterns use independent checks on distinct questions, separated by
          recorded difficulty, decision skill, activity and content revision.
          Each earlier and recent window needs at least{' '}
          {learningEvidenceRules.minimumItemsPerWindow} decisions from{' '}
          {learningEvidenceRules.minimumSessionsPerWindow} sessions. A change of{' '}
          {learningEvidenceRules.changeThresholdPoints} percentage points flags
          an observed increase or possible decline; smaller changes are labelled
          maintaining. These are pilot display rules, not validated measures of
          clinical competence. Different questions can still differ in
          difficulty.
        </p>
        <p>
          Guided work and repeated questions remain useful practice and are
          shown separately. Reference support never deducts points.
          Accessibility settings do not lower a result. This browser retains
          recent history, so these patterns describe available records, not a
          complete learning history.
        </p>
      </details>
    </section>
  )
}
