import Link from 'next/link'
import type { AttemptRecord } from '@/lib/learning/attempt-history'
import {
  learningEvidence,
  learningEvidenceRules,
} from '@/lib/learning/learning-evidence'

const labels = {
  insufficient: 'Not enough evidence',
  improving: 'Improving',
  maintaining: 'Maintaining',
  'possible-decline': 'Possible decline',
} as const
const credit = (value: number) => Number(value.toFixed(1))

export default function LearningEvidenceOverview({
  attempts,
  showHeading = true,
}: {
  attempts: AttemptRecord[]
  showHeading?: boolean
}) {
  const topics = learningEvidence(attempts)

  return (
    <section
      className="learning-evidence"
      aria-labelledby={showHeading ? 'learning-pattern-heading' : undefined}
      aria-label={showHeading ? undefined : 'Topic practice patterns'}
    >
      {showHeading && (
        <div className="progress-section-heading">
          <div>
            <h2 id="learning-pattern-heading">Topics &amp; skills</h2>
            <p>
              See what your recorded practice shows and choose your next step.
            </p>
          </div>
        </div>
      )}

      {topics.length ? (
        <div className="learning-evidence-grid">
          {topics.map((topic) => (
            <div
              className="learning-topic"
              key={topic.topicId}
              id={`progress-topic-${topic.topicId}`}
            >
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
              {topic.status === 'insufficient' &&
              topic.independentCount === 0 &&
              topic.guidedCount > 0 ? (
                <p>
                  Next step: try a short topic check. Guided practice stays
                  visible here, with no points deducted.
                </p>
              ) : null}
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
