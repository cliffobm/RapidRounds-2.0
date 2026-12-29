import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import {
  practiceLibrary,
  PRACTICE_LIBRARY_REVISION,
} from '@/lib/learning/practice-library'
import { practiceCoverage } from '@/lib/learning/practice-coverage'
import {
  createPracticeSession,
  practiceAttemptRecord,
} from '@/lib/learning/practice-session'
import LearningEvidenceOverview from './LearningEvidenceOverview'
import {
  newRemediationSession,
  saveRemediationSession,
} from '@/lib/learning/remediation'
import { setLearnerScope } from '@/lib/learning/storage'
beforeEach(() => {
  localStorage.clear()
  setLearnerScope(null)
})
describe('topics and skills', () => {
  it('offers six focused five-question comparison sets without promising a competency grade', () => {
    render(<LearningEvidenceOverview attempts={[]} />)
    const details = screen
      .getByText('Compare practice over time')
      .closest('details')!
    expect(details.open).toBe(false)
    const links = within(details).getAllByRole('link')
    expect(links).toHaveLength(6)
    expect(
      links.every((link) =>
        link.getAttribute('href')?.includes('mode=check&count=5&level=')
      )
    ).toBe(true)
    expect(
      within(details).getByText(/not readiness for independent clinical care/)
    ).toBeInTheDocument()
  })
  it('shows current question coverage and an explicit bank limit instead of an unattainable growth label', () => {
    const questions = practiceLibrary
      .filter((q) => q.collectionId === practiceLibrary[0]!.collectionId)
      .slice(0, 5)
    const session = createPracticeSession({
      mode: 'check',
      count: 5,
      id: 'topic-coverage',
    })!
    session.ids = questions.map((q) => q.id)
    session.answers = questions.map((q) => ({
      selected: q.correct[0]!,
      assisted: false,
    }))
    session.index = 4
    session.complete = true
    const attempts = [practiceAttemptRecord(session)]
    render(<LearningEvidenceOverview attempts={attempts} />)
    const coverage = practiceCoverage(
      practiceLibrary,
      PRACTICE_LIBRARY_REVISION
    ).topics.find((topic) => topic.questionIds.includes(questions[0]!.id))!
    expect(
      screen.getByText('Practice recorded', { exact: true })
    ).toBeInTheDocument()
    expect(
      screen.getByText('Growth comparison unavailable for this topic.')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Practice questions tried').nextElementSibling
    ).toHaveTextContent(`5 of ${coverage.questionIds.length}`)
    expect(
      screen.getByText(
        /Repeating questions alone cannot unlock a growth comparison/
      )
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Not enough evidence', { exact: true })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText('Improving', { exact: true })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Practice acute coronary syndromes →' })
    ).toHaveAttribute('href', '/practice?collection=acute_mi&mode=check')
    const details = screen
      .getByText('Evidence and decision skills')
      .closest('details')!
    expect(details.open).toBe(false)
    expect(
      within(details).getByText(
        /Questions tried counts each currently available practice question once/
      )
    ).toBeInTheDocument()
  })

  it('keeps old summaries useful without inventing trends or competency grades', () => {
    render(<LearningEvidenceOverview attempts={[]} />)
    expect(
      screen.getByRole('heading', { name: 'Topics & skills' })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Older summary scores stay in your history/)
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Improving', { exact: true })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', {
        name: 'Review opioids, sedation and breathing →',
      })
    ).not.toBeInTheDocument()
  })
  it('keeps saved guided reviews separate from independent topic evidence and the review plan', () => {
    expect(saveRemediationSession(newRemediationSession())).toBe(true)
    render(<LearningEvidenceOverview attempts={[]} />)
    expect(
      screen.queryByRole('link', { name: 'Continue review →' })
    ).not.toBeInTheDocument()
    expect(screen.queryByText('RECOMMENDED REVIEW')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Want a focused refresher?')
    ).not.toBeInTheDocument()
    expect(
      screen.getByText(/Older summary scores stay in your history/)
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Improving', { exact: true })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Focused review' })
    ).not.toBeInTheDocument()
  })
})
