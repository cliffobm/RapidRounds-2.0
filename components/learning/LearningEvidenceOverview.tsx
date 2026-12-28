import Link from 'next/link'
import type { AttemptRecord } from '@/lib/learning/attempt-history'
import {
  learningEvidence,
  learningEvidenceRules,
} from '@/lib/learning/learning-evidence'
import {
  PRACTICE_LIBRARY_REVISION,
  practiceLibrary,
} from '@/lib/learning/practice-library'
import {
  practiceCoverage,
  topicProgressExplanation,
  topicProgressLabel,
  triedPracticeQuestions,
} from '@/lib/learning/practice-coverage'

const currentCoverage = practiceCoverage(
  practiceLibrary,
  PRACTICE_LIBRARY_REVISION
)
const credit = (value: number) => Number(value.toFixed(1))

export default function LearningEvidenceOverview({
  attempts,
  showHeading = true,
}: {
  attempts: AttemptRecord[]
  showHeading?: boolean
}) {
  const topics = learningEvidence(attempts).map((topic) => {
    const coverage = currentCoverage.topics.find(
      (entry) => entry.topicId === topic.topicId
    )
    return {
      ...topic,
      coverage,
      tried: coverage ? triedPracticeQuestions(attempts, coverage) : null,
    }
  })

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
            <p>See your results, questions tried and next step.</p>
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
                  {topicProgressLabel(topic, topic.coverage)}
                </span>
              </div>
              {topic.lastPracticedAt ? (
                <p>
                  Last recorded practice:{' '}
                  {new Date(topic.lastPracticedAt).toLocaleDateString()}.
                </p>
              ) : null}
              {topic.status === 'insufficient' &&
              !topic.comparison &&
              topic.coverage &&
              !topic.coverage.trendAvailable ? (
                <p>Growth comparison unavailable for this topic.</p>
              ) : null}
              {topic.status === 'insufficient' &&
              topic.independentCount === 0 &&
              topic.guidedCount > 0 ? (
                <p>
                  Next step: try a short topic check. Guided practice stays
                  visible here, with no points deducted.
                </p>
              ) : null}
              <dl className="learning-evidence-counts">
                {topic.coverage ? (
                  <div>
                    <dt>Practice questions tried</dt>
                    <dd>
                      {topic.tried} of {topic.coverage.questionIds.length}
                    </dd>
                  </div>
                ) : null}
                <div>
                  <dt>New unassisted decisions</dt>
                  <dd>{topic.independentCount}</dd>
                </div>
                <div>
                  <dt>Repeated or supported</dt>
                  <dd>{topic.familiarCount + topic.guidedCount}</dd>
                </div>
              </dl>
              {topic.possible > 0 ? (
                <p className="learning-credit">
                  <strong>{topic.percentage}%</strong> on new unassisted
                  decisions · {credit(topic.earned)} of {credit(topic.possible)}{' '}
                  points. Includes different levels; not a competency grade.
                </p>
              ) : null}
              <details>
                <summary>Evidence and decision skills</summary>
                <p>{topicProgressExplanation(topic, topic.coverage)}</p>
                <p>
                  “New” means first recorded in the history currently available
                  here. Earlier exposure may not be recorded. {topic.sessions}{' '}
                  completed sessions contribute to this topic.
                </p>
                {topic.coverage ? (
                  <p>
                    Questions tried counts each currently available practice
                    question once, including guided work and earlier versions.
                    Case decisions are recorded separately. This is practice
                    coverage, not evidence of improvement.
                  </p>
                ) : null}
                <p>
                  Repeated decisions: {topic.familiarCount}. Guided or supported
                  decisions: {topic.guidedCount}. These remain separate from new
                  unassisted results.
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
          Finish a question set or case to see your practice here. Older summary
          scores stay in your history; they cannot establish question-level
          trends.
        </p>
      )}

      <details className="progress-history-method">
        <summary>About coverage and growth comparisons</summary>
        <p>
          Coverage shows the practice questions you have tried. The current bank
          has {currentCoverage.trendEligibleContextCount} topic, level and skill
          combinations with enough distinct questions for a growth comparison.
          Question totals and scores still build your practice history.
        </p>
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
          Accessibility settings do not lower a result. Comparisons describe the
          records available here; missing or earlier exposure cannot be
          reconstructed.
        </p>
      </details>
    </section>
  )
}
