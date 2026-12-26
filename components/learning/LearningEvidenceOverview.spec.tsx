import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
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
