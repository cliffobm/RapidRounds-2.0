import { clinicalText } from '@/lib/learning/clinical-language'
import {
  matchesAnswer,
  type EvolvingQuestion,
} from '@/lib/learning/evolving-types'
import { summarizePractice } from '@/lib/learning/practice-result'
import { getPracticeExplanation } from '@/lib/learning/practice-explanations'
import InlineReferenceText from './InlineReferenceText'
import LearningResultSummary from './LearningResultSummary'

export function PracticeScore({
  result,
  noun = 'decisions',
  label = 'PRACTICE SCORE',
  mode,
}: {
  result: ReturnType<typeof summarizePractice>
  noun?: 'decisions' | 'questions'
  label?: string
  mode?: string
}) {
  return (
    <LearningResultSummary
      className="practice-score"
      percentage={result.percentage}
      label={clinicalText(label)}
      {...(mode ? { mode } : {})}
      detail={
        <>
          {result.correct} of {result.answered} {noun} correct
        </>
      }
      stats={[
        { label: 'Correct', value: result.correct },
        { label: 'Incorrect', value: result.incorrect },
        { label: 'Not answered', value: result.unanswered },
      ]}
    >
      {result.assisted > 0 && (
        <p>Reference support used: {result.assisted}. No points deducted.</p>
      )}
      <details className="score-method">
        <summary>Score details</summary>
        <p>
          Correct answers ÷ answered {noun}, rounded. Each decision earns one
          point when all required responses are correct. Unanswered handoff
          decisions are excluded. Notes and confidence are not graded.
        </p>
        <p>
          This score describes this practice attempt; it does not establish
          clinical competence.
        </p>
      </details>
    </LearningResultSummary>
  )
}

export function QuestionExplanation({
  question,
  selected,
  skipped = false,
  variant = 'review',
}: {
  question: EvolvingQuestion & { id?: string }
  selected: string[]
  skipped?: boolean
  variant?: 'brief' | 'review'
}) {
  const explanation = getPracticeExplanation(question.id)
  const outcome = skipped
    ? 'unanswered'
    : matchesAnswer(question, selected)
      ? 'correct'
      : 'incorrect'
  const chosen = question.options.filter((option) =>
    selected.includes(option.id)
  )
  const correct = question.options.filter((option) =>
    question.correct.includes(option.id)
  )
  const mistaken = chosen.filter(
    (option) => !question.correct.includes(option.id)
  )
  const other = question.options.filter(
    (option) =>
      !selected.includes(option.id) && !question.correct.includes(option.id)
  )
  const explainOption = (option: EvolvingQuestion['options'][number]) =>
    explanation?.options.find((entry) => entry.optionId === option.id)?.why ??
    option.explanation
  if (variant === 'brief')
    return (
      <div
        className="scenario-feedback answer-review brief-answer"
        data-outcome={outcome}
      >
        <h3 className="feedback-result">
          {outcome === 'unanswered'
            ? 'Not answered'
            : outcome === 'correct'
              ? 'Correct'
              : 'Incorrect'}
        </h3>
        <p>
          <strong>
            {clinicalText(correct.map((option) => option.text).join(' · '))}
          </strong>
        </p>
        <p>
          <InlineReferenceText
            text={
              explanation?.brief ??
              correct.map((option) => option.explanation).join(' ')
            }
          />
        </p>
        <p className="quiet-label">Full answer review follows your results.</p>
      </div>
    )
  return (
    <div className="scenario-feedback answer-review" data-outcome={outcome}>
      <h3 className="feedback-result">
        {outcome === 'unanswered'
          ? 'Not answered'
          : outcome === 'correct'
            ? 'Correct'
            : 'Incorrect'}
      </h3>
      <section aria-label="Your answer">
        <h4>Your answer</h4>
        {skipped ? (
          <p>
            No answer submitted before the handoff. This decision is excluded
            from your score.
          </p>
        ) : (
          <ul>
            {chosen.map((option) => (
              <li key={option.id}>{clinicalText(option.text ?? '')}</li>
            ))}
          </ul>
        )}
      </section>
      <section aria-label="Correct answer">
        <h4>
          {correct.length === 1
            ? 'Correct answer'
            : `Correct answers — all ${correct.length} required`}
        </h4>
        {correct.map((option) => (
          <div key={option.id}>
            <p>
              <strong>{clinicalText(option.text ?? '')}</strong>
            </p>
            <p>
              <InlineReferenceText text={explainOption(option)} />
            </p>
          </div>
        ))}
      </section>
      {explanation && (
        <>
          <section aria-label="Clinical reasoning" className="deep-reasoning">
            <h4>Clinical reasoning</h4>
            {explanation.reasoning.map((paragraph, index) => (
              <p key={index}>
                <InlineReferenceText text={paragraph} />
              </p>
            ))}
          </section>
          {explanation.terms?.length ? (
            <section aria-label="Key terms">
              <h4>Key terms</h4>
              <dl className="rationale-terms">
                {explanation.terms.map((entry) => (
                  <div key={entry.term}>
                    <dt>{entry.term}</dt>
                    <dd>{clinicalText(entry.definition ?? '')}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
          {explanation.workedExample ? (
            <section className="rationale-example" aria-label="Worked example">
              <h4>Worked example</h4>
              <p>{clinicalText(explanation.workedExample)}</p>
            </section>
          ) : null}
          {explanation.caveat ? (
            <section aria-label="Context matters">
              <h4>Context matters</h4>
              <p>{clinicalText(explanation.caveat)}</p>
            </section>
          ) : null}
        </>
      )}
      {question.review && (
        <>
          <section aria-label="Key cues">
            <h4>Key cues</h4>
            <ul>
              {question.review.keyCues.map((cue) => (
                <li key={cue}>
                  <InlineReferenceText text={cue} />
                </li>
              ))}
            </ul>
          </section>
          <section aria-label="Clinical reasoning" className="deep-reasoning">
            <h4>Clinical reasoning</h4>
            <ol>
              {question.review.reasoning.map((step) => (
                <li key={step}>
                  <InlineReferenceText text={step} />
                </li>
              ))}
            </ol>
            {question.review.conflict && (
              <p>
                <strong>Competing evidence:</strong>{' '}
                <InlineReferenceText text={question.review.conflict} />
              </p>
            )}
          </section>
          {(question.review.anticipation || question.review.uncertainty) && (
            <section aria-label="Reassessment and uncertainty">
              <h4>Reassessment and uncertainty</h4>
              {question.review.anticipation && (
                <p>
                  <InlineReferenceText text={question.review.anticipation} />
                </p>
              )}
              {question.review.uncertainty && (
                <p>
                  <InlineReferenceText text={question.review.uncertainty} />
                </p>
              )}
            </section>
          )}
        </>
      )}
      {mistaken.length > 0 && (
        <section aria-label="Why your answer was incorrect">
          <h4>Why your answer was incorrect</h4>
          {mistaken.map((option) => (
            <p key={option.id}>
              <InlineReferenceText text={explainOption(option)} />
            </p>
          ))}
        </section>
      )}
      {other.length > 0 && (
        <details className="other-options">
          <summary>Other options</summary>
          {other.map((option) => (
            <div key={option.id}>
              <p>
                <strong>{clinicalText(option.text ?? '')}</strong>
              </p>
              <p>
                <InlineReferenceText text={explainOption(option)} />
              </p>
            </div>
          ))}
        </details>
      )}
      {explanation ? (
        <>
          <p className="feedback-takeaway">
            <strong>Takeaway:</strong> {explanation.takeaway}
          </p>
          <section
            aria-label="Rationale references"
            className="rationale-references"
          >
            <h4>References</h4>
            <ul>
              {explanation.references.map((reference) => (
                <li key={reference.url}>
                  <a href={reference.url} target="_blank" rel="noreferrer">
                    {reference.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}
      {question.review ? (
        <>
          <section
            aria-label="Clinical judgment debrief"
            className="feedback-takeaway"
          >
            <h4>Clinical judgment debrief</h4>
            <p>
              <InlineReferenceText text={question.review.debrief} />
            </p>
          </section>
          <section
            aria-label="Rationale references"
            className="rationale-references"
          >
            <h4>References</h4>
            <ul>
              {question.review.references.map((reference) => (
                <li key={reference.url}>
                  <a href={reference.url} target="_blank" rel="noreferrer">
                    {reference.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <p className="feedback-reflection">
          <strong>Reflection:</strong> {clinicalText(question.reflection ?? '')}
        </p>
      )}
    </div>
  )
}
