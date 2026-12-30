import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import LearningResultSummary, {
  ResultNextStep,
  openResultReview,
} from './LearningResultSummary'
import { PracticeScore } from './PracticeFeedback'
import { summarizePractice } from '@/lib/learning/practice-result'

describe('clear learning results', () => {
  it('shows the existing answered-question score and keeps the explanation optional', () => {
    const result = summarizePractice([
      { correct: true },
      { correct: true, assisted: true },
      { correct: false },
      { correct: false, skipped: true },
    ])
    const original = JSON.stringify(result)
    render(
      <PracticeScore
        noun="questions"
        result={result}
        mode="Independent practice"
      />
    )
    const score = within(
      screen.getByRole('region', { name: 'Practice result' })
    )
    expect(score.getByText('67%', { exact: true })).toBeVisible()
    expect(
      score.getByText('2 of 3 questions correct', { exact: true })
    ).toBeVisible()
    expect(score.getByText('Independent practice')).toBeVisible()
    expect(
      score.getByText('Reference support used: 1. No points deducted.')
    ).toBeVisible()
    const method = score.getByText(/Correct answers ÷ answered questions/)
    expect(method).not.toBeVisible()
    fireEvent.click(score.getByText('Score details', { exact: true }))
    expect(method).toBeVisible()
    expect(JSON.stringify(result)).toBe(original)
  })

  it('keeps partial-credit points separate from the overall percentage', () => {
    render(
      <LearningResultSummary
        percentage={88}
        label="Case score"
        detail="10.5 of 12 points"
        stats={[
          { label: 'Correct', value: 10 },
          { label: 'Partial', value: 1 },
          { label: 'Incorrect', value: 1 },
        ]}
      />
    )
    expect(screen.getByText('88%', { exact: true })).toBeVisible()
    expect(screen.getByText('10.5 of 12 points')).toBeVisible()
    expect(screen.getByText('Partial', { exact: true })).toBeVisible()
    expect(
      screen.queryByText(/passed|mastered|competent/i)
    ).not.toBeInTheDocument()
  })

  it('does not invent a percentage when nothing was answered', () => {
    render(
      <PracticeScore
        result={summarizePractice([{ correct: false, skipped: true }])}
      />
    )
    expect(screen.getByText('No scored decisions')).toBeVisible()
    expect(screen.getByText('No scored decisions')).toHaveAttribute(
      'data-empty',
      'true'
    )
    expect(screen.queryByText('0%')).not.toBeInTheDocument()
    expect(screen.getByText('0 of 0 decisions correct')).toBeVisible()
    expect(screen.getByText('Not answered', { exact: true })).toBeVisible()
  })

  it('opens the actual rationale disclosure before focusing its review anchor', () => {
    render(
      <>
        <button onClick={() => openResultReview('answer-review')}>
          Review answers
        </button>
        <details>
          <summary>Optional review</summary>
          <details id="answer-review">
            <summary>Decision 1</summary>
            <p>Detailed reasoning</p>
          </details>
        </details>
      </>
    )
    expect(screen.getByText('Detailed reasoning')).not.toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Review answers' }))
    expect(screen.getByText('Detailed reasoning')).toBeVisible()
    expect(screen.getByText('Decision 1')).toHaveFocus()
  })

  it('offers one explicit next destination while keeping alternatives optional', () => {
    render(
      <ResultNextStep
        title="Your next step"
        description="Medication safety"
        href="/review/medication-safety"
        actionLabel="Review medication safety →"
      >
        <details>
          <summary>More options</summary>
          <a href="/practice">Practice</a>
        </details>
      </ResultNextStep>
    )
    expect(
      screen.getByRole('link', { name: 'Review medication safety →' })
    ).toHaveAttribute('href', '/review/medication-safety')
    expect(
      screen.getByRole('link', { name: 'Practice', exact: true })
    ).not.toBeVisible()
    fireEvent.click(screen.getByText('More options'))
    expect(
      screen.getByRole('link', { name: 'Practice', exact: true })
    ).toBeVisible()
  })
})
