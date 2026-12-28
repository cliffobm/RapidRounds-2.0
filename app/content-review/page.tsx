import Link from 'next/link'
import LearningDataNotice from '@/components/learning/LearningDataNotice'
import { currentContentInventory as inventory } from '@/lib/learning/content-inventory'
import { studyUnits } from '@/lib/learning/study'
import { glossaryEntries, valueExamples } from '@/lib/learning/glossary'

export default function ContentReviewPage() {
  const coverage = inventory.practiceCoverage
  return (
    <div className="rr-experience pathway-layout page-enter">
      <Link className="back-link" href="/home">
        ← Your learning
      </Link>
      <p className="eyebrow">CONTENT & REVIEW STATUS</p>
      <h1>Behind the learning</h1>
      <p>
        RapidRounds is a draft educational review. Practice supports learning;
        no activity has a validated passing standard or establishes clinical
        competence. Named clinical approval remains pending.
      </p>

      <section
        className="pathway-section"
        aria-labelledby="current-coverage-heading"
      >
        <h2 id="current-coverage-heading">Current learning content</h2>
        <ul>
          <li>
            <strong>{inventory.questionCount} practice questions</strong> in{' '}
            {inventory.collections.length} collections, used by mixed Rapid
            Rounds and focused Practice.
          </li>
          <li>
            <strong>{inventory.cases.length} Case Room families</strong> with{' '}
            {inventory.courseCount} authored courses and{' '}
            {inventory.caseDecisionCount} decisions across those courses.
            Courses share teaching concepts; these are not independent
            assessment samples.
          </li>
          <li>
            {studyUnits.length} study units, {glossaryEntries.length} glossary
            entries and {valueExamples.length} educational value examples.
          </li>
        </ul>
        <p>
          Cases unfold through authored updates. Answers affect feedback and
          scores, rather than selecting a simulated physiologic response.
          Earlier formats and saved historical editions remain separate from
          this active catalog.
        </p>
        <details>
          <summary>Practice collections and edition</summary>
          <p>
            Current question edition: <code>{inventory.practiceRevision}</code>.
            Saved sessions retain their original edition.
          </p>
          <ul className="coverage-list">
            {inventory.collections.map((collection) => (
              <li key={collection.id}>
                <Link
                  href={`/practice?collection=${encodeURIComponent(collection.id)}`}
                >
                  {collection.title}
                </Link>
                <span>{collection.count} questions · Draft</span>
              </li>
            ))}
          </ul>
        </details>
        <details>
          <summary>Case editions and sources</summary>
          {inventory.cases.map((story) => (
            <div key={story.id}>
              <h3>
                <Link href={story.href}>{story.title}</Link>
              </h3>
              <p>
                {story.courses} courses · {story.decisionsPerCourse.join(' / ')}{' '}
                decisions per course · Revision {story.revision}
              </p>
              <ul>
                {story.references.map((reference) => (
                  <li key={reference.url}>
                    <a href={reference.url} target="_blank" rel="noreferrer">
                      {reference.title} ↗
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </details>
      </section>

      <section
        className="pathway-section"
        aria-labelledby="results-meaning-heading"
      >
        <h2 id="results-meaning-heading">What results can tell you</h2>
        <p>
          Scores describe the decisions in that activity. Your history keeps
          results, repeated practice and supported learning visible. They are
          not licensure predictions, employment assessments or unit competency
          signoff.
        </p>
        <details>
          <summary>Practice coverage and trends</summary>
          <p>
            An earlier-to-recent comparison needs at least{' '}
            {coverage.minimumDistinctQuestions} distinct comparable questions
            across {coverage.minimumSessions} sessions. Repeated or supported
            questions cannot replace independent decisions. Bloom stages do not
            establish measured difficulty.
          </p>
          <p>
            {coverage.trendEligibleContextCount === 0
              ? 'The current question bank has no topic, level and decision-skill group large enough for that comparison. Progress therefore emphasizes practice coverage and recorded results. Repeating the same questions will not unlock a new independent trend.'
              : `${coverage.trendEligibleContextCount} current question groups meet the content-count requirement. A comparison still needs eligible recorded sessions; adequate content does not validate the score or establish improvement.`}
          </p>
          <p>
            Coverage counts use the active question edition; related case
            decisions and archived question editions are not added to inflate
            availability.
          </p>
        </details>
      </section>

      <section
        className="pathway-section"
        aria-labelledby="learning-data-heading"
      >
        <h2 id="learning-data-heading">Where your progress is saved</h2>
        <LearningDataNotice />
      </section>

      <section
        className="pathway-section"
        aria-labelledby="clinical-review-heading"
      >
        <h2 id="clinical-review-heading">Clinical review</h2>
        <p>
          Sources inform the drafts. A named educator and independent clinical
          reviewer still need to approve exact revisions, keys, distractors,
          rationales and scope boundaries. Intended difficulty and
          decision-skill tags are editorial; they are not calibrated
          measurements.
        </p>
        <details>
          <summary>Before a wider pilot</summary>
          <ol>
            <li>
              Resolve clinical disagreements and record revision-specific
              approval.
            </li>
            <li>
              Check source sections, permissions and correction/review dates.
            </li>
            <li>
              Complete learner, physical-device, accessibility and
              account-saving acceptance checks.
            </li>
            <li>Confirm retention and deletion handling with the organizer.</li>
          </ol>
          <p>
            No app result replaces local policy, professional judgment or
            clinical supervision.
          </p>
        </details>
      </section>

      <section className="pathway-section">
        <h2>Contribute material</h2>
        <p>
          Use fictional composite cases and material you have permission to
          share. Include source versions and your reasoning. Do not include
          identifiable client records.
        </p>
        <div className="continue-links">
          <a
            className="rr-button"
            href="/content-intake/question-template.csv"
            download
          >
            Download question intake spreadsheet
          </a>
          <a
            className="rr-button-secondary"
            href="/content-intake/case-template.txt"
            download
          >
            Download case intake template
          </a>
        </div>
        <p>
          These are authoring downloads. This review has no client-record upload
          feature.
        </p>
      </section>
    </div>
  )
}
